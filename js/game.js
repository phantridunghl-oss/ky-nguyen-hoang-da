window.KNG = window.KNG || {};

(function() {
  let SAVE_KEY = 'kng_save_guest';
  const SAVE_VERSION = '1.8.9';
  const BASE_MAX_LEVEL = 300;
  const ABSOLUTE_MAX_LEVEL = 500;
  const MAX_PLAYER_LEVEL = ABSOLUTE_MAX_LEVEL;
  const MAX_WILD_LEVEL = 500;
  const BOSS_TEK_MAP = {
    boss_arachne: { tek: 'tek_arachne', label: 'Cung Độc & Giáp Tơ' },
    boss_wendigo: { tek: 'tek_wendigo', label: 'Lưỡi Hái & Giáp Băng' },
    boss_ignis_rex: { tek: 'tek_ignis', label: 'Pháo Nham & Đại Kiếm' },
    boss_leviathan: { tek: 'tek_leviathan', label: 'Đinh Ba & Giáp Hải' },
    boss_chronos_prime: { tek: 'tek_chronos', label: 'Railgun, Giáp & Siêu EMP' }
  };
  const BOSS_ORDER = ['boss_arachne', 'boss_wendigo', 'boss_ignis_rex', 'boss_leviathan', 'boss_chronos_prime'];
  function getPlayerMaxLevel() {
    if (!state || !state.player) return BASE_MAX_LEVEL;
    const def = Array.isArray(state.player.defeatedBosses) ? state.player.defeatedBosses : [];
    const uniq = def.filter((v, i, a) => BOSS_TEK_MAP[v] && a.indexOf(v) === i).length;
    return Math.min(ABSOLUTE_MAX_LEVEL, BASE_MAX_LEVEL + uniq * 40);
  }
  function showAscensionBanner(msg) {
    const old = document.querySelector('.ascension-banner'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'ascension-banner';
    el.innerHTML = msg;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 5200);
  }
  window.KNG.MAX_PLAYER_LEVEL = ABSOLUTE_MAX_LEVEL;
  window.KNG.MAX_WILD_LEVEL = MAX_WILD_LEVEL;
  window.KNG.getPlayerMaxLevel = getPlayerMaxLevel;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
  let viewW = window.innerWidth, viewH = window.innerHeight, curDpr = 1;
  const avatarCanvas = document.getElementById('hero-avatar-canvas');
  let _lastAvatarHeroId = null;
  const miniCanvas = document.getElementById('minimap-canvas');

  let state = null, running = false, lastTs = 0, frameAccum = 0;
  let manualPaused = false, _wasLoopPaused = false, autoSaveTimer = null;
  let fpsCount = 0, fpsTimer = 0, curFps = 60;
  let keys = {}, joy = { active: false, dx: 0, dy: 0 };
  let attackHold = false, autoAttackCd = 0, activeTechTab = 'weapons';
  let activeEnhTab = 'upgrade', selectedEnhKey = '';
  let selectedAltarDiff = 'beta', activeShopTab = 'buy', activeShopCat = 'mat', activeSellFilter = 'all', activeGuideTab = 'zones';
  let adminUnlocked = false, currentModal = null, gmTab = 'player';
  let statAllocMult = 1, showResetConfirm = false;
  const GAME_VERSION = '2.6.0';
  window.KNG.getLiveState = () => state;
  const DEFAULT_WORLD_RATES = {
    exp: 1.0, harvest: 1.0, resourceRespawn: 1.0, smeltSpeed: 1.0, craftSpeed: 1.0, lootQuality: 1.0,
    playerDmg: 1.0, tamedDmg: 1.0, wildDmg: 1.0, hungerDrain: 1.0, staminaDrain: 1.0, weightMult: 1.0, durabilityDrain: 1.0,
    tame: 1.0, hatchSpeed: 1.0, matureSpeed: 1.0, matingSpeed: 1.0, mutationRate: 1.0, torporDrain: 1.0,
    dinoCount: 1.0, daySpeed: 1.0, spoilTime: 1.0
  };
  const DEFAULT_WORLD_SETTINGS = {
    wildMaxLevel: 500, keepInvOnDeath: true, harshWeather: true, worldEvents: true, instantRespawn: false, wildFleeOnTorpor: true
  };
  function getWorldRates() {
    const aw = window.KNG && window.KNG.ActiveWorld;
    const src = (aw && aw.rates && typeof aw.rates === 'object') ? aw.rates : {};
    const num = (k, lo, hi, fb) => {
      const raw = src[k];
      const n = Number(raw !== undefined && raw !== null ? raw : fb);
      return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : DEFAULT_WORLD_RATES[k];
    };
    const legBreed = Number.isFinite(Number(src.breed)) ? Number(src.breed) : undefined;
    const legDrain = Number.isFinite(Number(src.drain)) ? Number(src.drain) : undefined;
    const legPDmg = Number.isFinite(Number(src.playerDmg)) ? Number(src.playerDmg) : undefined;
    const hatchSpeed = num('hatchSpeed', 0.5, 20.0, legBreed);
    const hungerDrain = num('hungerDrain', 0.0, 3.0, legDrain);
    return {
      exp: num('exp', 0.2, 10.0),
      harvest: num('harvest', 0.2, 10.0),
      resourceRespawn: num('resourceRespawn', 0.2, 5.0),
      smeltSpeed: num('smeltSpeed', 0.5, 10.0),
      craftSpeed: num('craftSpeed', 0.5, 10.0),
      lootQuality: num('lootQuality', 0.5, 5.0),
      playerDmg: num('playerDmg', 0.2, 5.0),
      tamedDmg: num('tamedDmg', 0.2, 5.0, legPDmg),
      wildDmg: num('wildDmg', 0.2, 5.0),
      hungerDrain,
      staminaDrain: num('staminaDrain', 0.0, 3.0, legDrain),
      weightMult: num('weightMult', 0.5, 10.0),
      durabilityDrain: num('durabilityDrain', 0.0, 3.0),
      tame: num('tame', 0.5, 15.0),
      hatchSpeed,
      matureSpeed: num('matureSpeed', 0.5, 20.0, legBreed),
      matingSpeed: num('matingSpeed', 0.5, 10.0, legBreed),
      mutationRate: num('mutationRate', 0.5, 5.0),
      torporDrain: num('torporDrain', 0.3, 3.0),
      dinoCount: num('dinoCount', 0.4, 2.5),
      daySpeed: num('daySpeed', 0.25, 4.0),
      spoilTime: num('spoilTime', 0.5, 10.0),
      // Alias tương thích ngược
      breed: hatchSpeed,
      drain: hungerDrain
    };
  }
  function getWorldSettings() {
    const aw = window.KNG && window.KNG.ActiveWorld;
    const src = (aw && aw.settings && typeof aw.settings === 'object') ? aw.settings : {};
    const cap = Number(src.wildMaxLevel);
    return {
      wildMaxLevel: [150, 300, 450, 500, 750, 1000].includes(cap) ? cap : DEFAULT_WORLD_SETTINGS.wildMaxLevel,
      keepInvOnDeath: typeof src.keepInvOnDeath === 'boolean' ? src.keepInvOnDeath : DEFAULT_WORLD_SETTINGS.keepInvOnDeath,
      harshWeather: typeof src.harshWeather === 'boolean' ? src.harshWeather : DEFAULT_WORLD_SETTINGS.harshWeather,
      worldEvents: typeof src.worldEvents === 'boolean' ? src.worldEvents : DEFAULT_WORLD_SETTINGS.worldEvents,
      instantRespawn: typeof src.instantRespawn === 'boolean' ? src.instantRespawn : DEFAULT_WORLD_SETTINGS.instantRespawn,
      wildFleeOnTorpor: typeof src.wildFleeOnTorpor === 'boolean' ? src.wildFleeOnTorpor : DEFAULT_WORLD_SETTINGS.wildFleeOnTorpor
    };
  }
  function getEffectivePetMaxWeight(pet) {
    return Math.max(1, Math.round(Number((pet && pet.maxWeight) || 250) * getWorldRates().weightMult));
  }
  window.KNG.getWorldRates = getWorldRates;
  window.KNG.getWorldSettings = getWorldSettings;
  window.KNG.getEffectivePetMaxWeight = getEffectivePetMaxWeight;
  window.KNG.onWorldConfigUpdated = () => {
    try { recalcStats(); updateHUD(); } catch (_) {}
  };

  const CLOSE_SKILL_PATTERNS = new Set([
    'cone_breath', 'aoe_pulse', 'predator_pounce', 'barrel_roll', 'physics_charge',
    'earthshaker', 'death_roll', 'wing_gust', 'apex_roar', 'alarm_roar',
    'tranq_tongue', 'tail_knockback', 'sonic_screech', 'shield_brace', 'melee',
    'tail_sweep', 'stomp_quake', 'pounce_rend', 'charge', 'dash', 'quake'
  ]);
  const CLOSE_SKILL_IDS = new Set([
    'theri_sickle_flurry', 'cerberus_hell_fangs', 'mosa_abyss_crush', 'bronto_tail_quake',
    'brachio_stomp_quake', 'diplo_herd_ram', 'doedi_roll_charge', 'phys_charge',
    'emp_charge', 'kirin_thunder_arc', 'plesio_whirlpool_bite', 'parasaur_alarm_roar',
    'terror_flash_peck', 'frog_tranq_tongue', 'beaver_tail_knock'
  ]);
  function isSpecialInRange(spSkill, dist) {
    if (!spSkill) return false;
    const isClose = CLOSE_SKILL_PATTERNS.has(spSkill.pattern) || CLOSE_SKILL_IDS.has(spSkill.id);
    const minR = typeof spSkill.minRange === 'number' ? spSkill.minRange : (isClose ? 0 : 45);
    const maxR = Math.max(95, Number(spSkill.range) || 240);
    return dist >= minR && dist <= maxR;
  }
  const GIANT_STEP_PREF_KEY = 'KNG_GIANT_STEP_SHAKE';
  const GIANT_LAND_SPECIES = new Set([
    'giganotosaurus', 'trex', 'spinosaurus', 'mammoth', 'aether_rex',
    'mecha_spino', 'therizinosaurus', 'woolly_rhino', 'cerberus',
    'aether_trike', 'mecha_stego', 'triceratops', 'stego'
  ]);
  const GIANT_HEAVY_SPECIES = new Set([
    'giganotosaurus', 'trex', 'spinosaurus', 'mammoth', 'aether_rex', 'mecha_spino'
  ]);
  function loadGiantStepPref() {
    try {
      const v = typeof localStorage !== 'undefined' && localStorage.getItem(GIANT_STEP_PREF_KEY);
      if (v === '0' || v === 'false') return false;
    } catch (_) {}
    return true;
  }
  function saveGiantStepPref(val) {
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(GIANT_STEP_PREF_KEY, val ? '1' : '0');
    } catch (_) {}
  }
  const MAX_DEPLOYED_PETS = 20;
  const CHEST_RESPAWN_MS = 15 * 60 * 1000;
  const ELITE_SEAL_MAP = {
    forest: 'seal_moc', cave_moss: 'seal_moc',
    swamp: 'seal_doc', cave_poison: 'seal_doc',
    redwood_steppe: 'seal_nham', rocky_mountains: 'seal_nham', cave_mountain: 'seal_nham', cave_core: 'seal_nham',
    tropical_islands: 'seal_hai', deep_ocean: 'seal_hai', cave_coral: 'seal_hai',
    snow_peaks: 'seal_bang', cave_ice: 'seal_bang', sky_islands: 'seal_bang',
    volcano_ash: 'seal_hoa', steel_ruins: 'seal_hoa'
  };
  function countDeployedPets() {
    return ((state && state.pets) || []).filter(pt => pt && pt.zoneId !== null).length;
  }
  function isChestOpened(key) {
    if (!state || !state.openedChests) return false;
    const val = state.openedChests[key];
    if (!val) return false;
    if (val === true) { delete state.openedChests[key]; return false; }
    const ts = Number(val);
    if (!Number.isFinite(ts) || ts <= Date.now()) { delete state.openedChests[key]; return false; }
    return true;
  }
  function getSkillV222Api() {
    return {
      damageEntity, applyStatus, floater, toast, logChat, spawnParticles, resolveFreePosition, moveWithSlide,
      dropAggroOn: (petRef, playerRef) => {
        (state.entities || []).forEach(e => {
          if (!e || e.dead || !e.aiTarget) return;
          if (e.aiTarget.ref === petRef || (playerRef && e.aiTarget.ref === playerRef)) e.aiTarget = null;
        });
      },
      playRoar: (tier) => { if (window.KNG.Audio) window.KNG.Audio.playCreature('roar', tier || 3); }
    };
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  window.KNG.escHtml = escHtml;
  const _arkWS = window.KNG.ArkWeightStats || null;
  const _p3 = window.KNG.PatchPart3V144 || null;
  const _p2 = window.KNG.PatchPart2V144 || null;
  const _p1 = window.KNG.PatchPart1V144 || null;
  const _u143 = window.KNG.UnifiedV143 || null;
  let petCenterTab = 'pet', lastPetDetailRef = null, arkSortMode = 'cat', petLongPressTimer = null;
  const _c141 = window.KNG.CombatV141 || null;
  const weaponCtrl = _c141 ? new _c141.WeaponCombatController() : null;
  const touchNav = _c141 ? new _c141.TouchNavigationController() : null;
  const _p145 = window.KNHD_PATCH_V145 || window.KNG.PatchV145 || null;
  const _v151 = window.KNG.ArkHudOverhaul || window.KNHD_ARK_OVERHAUL_V151 || null;
  const tapAim = (_p145 && _p145.TapAimController) ? new _p145.TapAimController() : null;
  const mobileInteract = null;
  const hotbarCtrl = (_v151 && _v151.Hotbar10Controller) ? new _v151.Hotbar10Controller() : null;
  let arkLeftTab = 'inv', arkSelectedRecipeIdx = -1, arkSelectedToken = null, arkStatStep = 1, arkStatHoldTimer = null;
  function screenToWorld(cx, cy) {
    if (!canvas || !state) return null;
    const r = canvas.getBoundingClientRect();
    const z = state.camZoom || 1.0;
    return { x: (cx - r.left - viewW / 2) / z + state.camX, y: (cy - r.top - viewH / 2) / z + state.camY };
  }
  function worldToScreen(wx, wy) {
    if (!state) return null;
    const z = state.camZoom || 1.0;
    return { x: (wx - state.camX) * z + viewW / 2, y: (wy - state.camY) * z + viewH / 2 };
  }
  let gameStarted = false;
  function getInvAmmoAdapter(w) {
    return {
      countAmmo: () => (w && w.ammo) ? (state.inv[w.ammo] || 0) : 999,
      consumeAmmo: (_, n) => {
        if (w && w.ammo) {
          state.inv[w.ammo] = Math.max(0, (state.inv[w.ammo] || 0) - n);
          if (state.inv[w.ammo] <= 0) delete state.inv[w.ammo];
        }
      },
      playSfx: (kind) => {
        if (!window.KNG.Audio) return;
        if (kind === 'reload_done') window.KNG.Audio.play('click');
        else if (kind === 'shell_insert') window.KNG.Audio.play('click');
        else window.KNG.Audio.play('swing');
      }
    };
  }
  function triggerManualReload() {
    if (!weaponCtrl || state.mounted) return;
    const w = getWeapon();
    const ok = weaponCtrl.startReload(w.id, w, getInvAmmoAdapter(w));
    if (ok) toast(`🔄 Đang nạp đạn ${w.name}...`, 'info');
    else {
      const hs = weaponCtrl.getHudState(w.id, w, getInvAmmoAdapter(w));
      if (hs.isRanged && hs.curMag < hs.magSize && hs.reserve <= 0) toast('Hết đạn dự trữ trong túi!', 'bad');
    }
    updateHUD();
  }
  let activeSettingsTab = 'gfx', listeningBindKey = null;

  function hdIcon(id, fallback, px, rarity) {
    if (window.KNG.UIHooks && typeof window.KNG.UIHooks.getIconHTML === 'function') {
      const html = window.KNG.UIHooks.getIconHTML(id, {
        px: px || 22, rarity: rarity || null, autoRarity: !rarity, fallback: fallback || '📦'
      });
      if (html) return html;
    }
    return fallback || '📦';
  }

  function getBestiaryBonuses() {
    const b = (state && state.bestiary) || {};
    const allIds = [...(window.KNG.CREATURES || []).map(c => c.id), ...Object.keys(window.KNG.BOSSES || {})];
    const count = allIds.filter(id => b[id] && b[id].tamed > 0).length;
    return {
      count,
      total: allIds.length,
      weightBonus: (count >= 10 ? 30 : 0) + (count >= 45 ? 50 : 0),
      staBonus: count >= 25 ? 25 : 0,
      expMult: count >= 40 ? 1.15 : 1.0,
      atkMult: count >= 45 ? 1.10 : 1.0,
      title: count >= 45 ? '🏆 Thợ Săn Huyền Thoại' : ''
    };
  }

  const SILVER_TIDE_ZONES = new Set(['beach', 'coral_coast', 'great_river', 'fresh_valley', 'tropical_islands', 'deep_ocean', 'abyssal_ocean', 'cave_coral', 'cave_abyss']);
  const SILVER_TIDE_DROPS = new Set(['fish', 'pearl', 'black_pearl', 'shell', 'oil']);

  function spawnAlphaPackEntities(ev) {
    if (!ev || ev.type !== 'alpha_pack' || ev.zoneId !== state.zoneId) return;
    if (ev.alphaSpawned) return;
    const z = window.KNG.ZONES[state.zoneId];
    if (!z || z.safeZone || !z.creatures || !z.creatures.length) return;
    ev.alphaSpawned = true;
    const pool = z.creatures.map(id => window.KNG.CREATURE_MAP[id]).filter(Boolean);
    const strongPool = pool.filter(s => (s.sizeTier || 1) >= 2 && s.diet !== 'passive');
    const usePool = strongPool.length ? strongPool : pool;
    const terrain = state.terrain;
    for (let i = 0; i < 3; i++) {
      const sp = usePool[Math.floor(Math.random() * usePool.length)];
      if (!sp) continue;
      const ang = (Math.PI * 2 * i) / 3 + Math.random() * 0.6;
      const dist = 240 + Math.random() * 200;
      let ax = Math.max(180, Math.min(z.width - 180, state.player.x + Math.cos(ang) * dist));
      let ay = Math.max(180, Math.min(z.height - 180, state.player.y + Math.sin(ang) * dist));
      if (isPureAquaticSpecies(sp) && terrain && terrain.findNearestDeepWater) {
        const dw = terrain.findNearestDeepWater(ax, ay, 800);
        if (dw) { ax = dw.x; ay = dw.y; }
      }
      const lv = Math.min(getWorldSettings().wildMaxLevel, Math.max(z.wildLvMin || 15, (z.wildLvMax || 80)));
      const maxHp = Math.round(sp.hp * (1 + lv * 0.14) * 1.8);
      const ent = {
        id: 'alpha_' + Date.now() + '_' + i, spec: sp, creatureId: sp.id,
        name: '★ Alpha ' + sp.name, habitat: sp.habitat || 'land',
        mecha: !!sp.mecha, element: sp.elem || null, isElite: true, isAlphaPack: true,
        isBoss: false, isBaby: false, gender: Math.random() < 0.5 ? 'male' : 'female',
        lv, hp: maxHp, maxHp, atk: Math.round(sp.atk * (1 + lv * 0.04) * 1.3), spd: sp.spd,
        x: ax, y: ay, prevX: ax, prevY: ay, faceX: 1, dir: 'right', seed: Math.random() * 10,
        scale: (sp.scale || 1) * 1.2, hitFlash: 0, lungeT: 0, atkCd: 1, statusEffects: {},
        torpor: 0, maxTorpor: window.KNG.getCreatureMaxTorpor ? window.KNG.getCreatureMaxTorpor(sp, lv) : 200,
        emp: 0, damageContributors: {}, provoked: 15, dead: false
      };
      state.entities.push(ent);
    }
    toast('👑 Đàn 3 Thú Alpha / Tinh Anh đã xuất hiện gần đây!', 'bad');
  }

  function triggerWorldEvent(forcedType) {
    const v250 = window.KNG.V250;
    const order = (v250 && v250.WORLD_EVENT_ORDER) || ['aether_meteor', 'blood_moon'];
    const defs = (v250 && v250.WORLD_EVENTS) || {};
    let type = forcedType;
    if (!type || !defs[type]) {
      const candidates = order.filter(id => id !== state.lastWorldEventType);
      type = candidates[Math.floor(Math.random() * candidates.length)] || order[0];
    }
    state.lastWorldEventType = type;
    const def = defs[type] || { id: type, icon: '⚡', name: type, dur: 180, color: '#38f9ff', desc: '' };
    const landZones = Object.values(window.KNG.ZONES).filter(z => !z.safeZone && !z.isCave && !z.isOcean);
    const surfaceZones = Object.values(window.KNG.ZONES).filter(z => !z.safeZone && !z.isCave);
    const pickZone = (arr) => arr[Math.floor(Math.random() * arr.length)] || window.KNG.ZONES.forest;

    if (type === 'aether_meteor') {
      const z = pickZone(landZones);
      const mx = Math.round(z.width * (0.28 + Math.random() * 0.44));
      const my = Math.round(z.height * (0.28 + Math.random() * 0.44));
      state.worldEvent = { type, icon: def.icon, name: `${def.icon} ${def.name} (${z.name})`, desc: def.desc, color: def.color, zoneId: z.id, x: mx, y: my, meteorHarvestedCount: 0, endsAt: state.time + def.dur };
      if (state.zoneId === z.id) spawnMeteorNodes(state.worldEvent);
      toast(`${def.icon} SỰ KIỆN: ${def.name} rơi tại ${z.name}!`, 'good');
      logChat(`[Sự kiện] ${def.name} rơi tại ${z.name} (${mx}, ${my})!`, 'sys');
    } else if (type === 'supply_surge') {
      const z = (!window.KNG.ZONES[state.zoneId].safeZone && !window.KNG.ZONES[state.zoneId].isCave) ? window.KNG.ZONES[state.zoneId] : pickZone(surfaceZones);
      state.worldEvent = { type, icon: def.icon, name: `${def.icon} ${def.name} (${z.name})`, desc: def.desc, color: def.color, zoneId: z.id, remainingDrops: 3, endsAt: state.time + def.dur };
      if (state.zoneId === z.id) { spawnSupplyDrop(3); state.worldEvent.remainingDrops = 2; }
      toast(`${def.icon} SỰ KIỆN: ${def.name} tại ${z.name} (3 Hòm chất lượng cao)!`, 'good');
      logChat(`[Sự kiện] ${def.name}: 3 Hòm Tiếp Tế chất lượng cao thả xuống ${z.name}!`, 'sys');
    } else if (type === 'alpha_pack') {
      const z = (!window.KNG.ZONES[state.zoneId].safeZone && !window.KNG.ZONES[state.zoneId].isCave) ? window.KNG.ZONES[state.zoneId] : pickZone(surfaceZones);
      state.worldEvent = { type, icon: def.icon, name: `${def.icon} ${def.name} (${z.name})`, desc: def.desc, color: def.color, zoneId: z.id, alphaSpawned: false, endsAt: state.time + def.dur };
      if (state.zoneId === z.id) spawnAlphaPackEntities(state.worldEvent);
      toast(`${def.icon} SỰ KIỆN: ${def.name} tại ${z.name}!`, 'bad');
      logChat(`[Sự kiện] ${def.name} xuất hiện tại ${z.name}!`, 'sys');
    } else if (type === 'merchant_fair') {
      state.worldEvent = { type, icon: def.icon, name: `${def.icon} ${def.name}`, desc: def.desc, color: def.color, zoneId: 'camp', endsAt: state.time + def.dur };
      toast(`${def.icon} SỰ KIỆN: ${def.name} — Cửa Hàng Vàng giảm 20% giá mua, tăng 15% giá bán!`, 'good');
      logChat(`[Sự kiện] ${def.name} bắt đầu tại Doanh Trại (4 phút)!`, 'sys');
    } else {
      state.worldEvent = { type, icon: def.icon, name: `${def.icon} ${def.name}`, desc: def.desc, color: def.color, zoneId: null, endsAt: state.time + def.dur };
      toast(`${def.icon} SỰ KIỆN: ${def.name} — ${def.desc}`, type === 'blood_moon' ? 'bad' : 'good');
      logChat(`[Sự kiện] ${def.name} bắt đầu: ${def.desc}`, 'sys');
    }
    updateHUD();
  }

  function spawnMeteorNodes(ev) {
    if (!ev || ev.type !== 'aether_meteor' || ev.zoneId !== state.zoneId) return;
    ev.meteorHarvestedCount = Math.max(0, Number(ev.meteorHarvestedCount) || 0);
    if (ev.meteorHarvestedCount >= 8) return;
    const hasAliveMeteor = (state.props || []).some(pr => pr && pr.isMeteorNode && pr.hp > 0);
    if (hasAliveMeteor) return;
    const kinds = ['crystal_node', 'crystal_node', 'crystal_node', 'crystal_node', 'metal_node', 'metal_node', 'metal_node', 'obsidian_node'];
    const remaining = Math.max(0, kinds.length - ev.meteorHarvestedCount);
    for (let i = 0; i < remaining; i++) {
      const k = kinds[i];
      const a = (i / kinds.length) * Math.PI * 2;
      const r = 40 + (i % 2) * 32;
      state.props.push({ kind: k, x: ev.x + Math.cos(a) * r, y: ev.y + Math.sin(a) * r, hp: 120, maxHp: 120, seed: Math.random() * 10, isMeteorNode: true });
    }
    state.fx.push({ kind: 'roar', x: ev.x, y: ev.y, r: 180, color: '#2ae8ff', life: 0.7, maxLife: 0.7 });
  }

  function handleMeteorNodeBroken(pr, harvestPet) {
    if (!pr || !pr.isMeteorNode) return false;
    const bonus = 1 + (Math.random() < 0.5 ? 1 : 0);
    routeLoot('element_crystal', bonus, harvestPet, pr.x, pr.y, true);
    if (Math.random() < 0.55) routeLoot('gold_ore', 1, harvestPet, pr.x, pr.y, true);
    state.player.gold = (state.player.gold || 0) + 80;
    floater(pr.x, pr.y - 36, `+${bonus} TTNT +80G`, '#4df5ff');
    if (state.worldEvent && state.worldEvent.type === 'aether_meteor') {
      state.worldEvent.meteorHarvestedCount = (Number(state.worldEvent.meteorHarvestedCount) || 0) + 1;
    }
    pr.regrowAt = 0;
    return true;
  }

  function fireGroupWhistle(kind) {
    const T = window.KNG.Taming;
    if (!T || !state.pets) return;
    const p = state.player;
    const poolPets = (state.pets || []).filter(pt => !pt.ignoreWhistles);
    if (kind === 'attack') {
      let tgt = (state.lastHitEntity && !state.lastHitEntity.dead && !state.lastHitEntity.sleeping) ? state.lastHitEntity : null;
      if (!tgt) {
        let bestBossD = 950;
        (state.entities || []).forEach(e => {
          if (!e.isBoss || e.dead || e.sleeping || e.hackable) return;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= bestBossD) { bestBossD = d; tgt = e; }
        });
      }
      if (!tgt) {
        let bestD = 650;
        (state.entities || []).forEach(e => {
          if (e.dead || e.sleeping || e.hackable) return;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < bestD) { bestD = d; tgt = e; }
        });
      }
      if (!tgt) { toast('Không có Boss (950px) hoặc mục tiêu (650px) để hội đồng!', 'info'); return; }
      const n = T.whistleAttackTarget(poolPets, state.zoneId, p.x, p.y, tgt);
      toast(`📣 Tập trung tấn công ${tgt.name}! (${n} thú)`, 'good');
    } else if (kind === 'follow') {
      const n = T.whistleFollowAll(poolPets, state.zoneId, p.x, p.y);
      toast(`🐾 Toàn quân Theo Tôi & ngừng đánh! (${n} thú)`, 'good');
    } else if (kind === 'stop') {
      const n = T.whistleStopPassive(poolPets, state.zoneId, p.x, p.y);
      toast(`🛑 Toàn quân Đứng Yên / Thụ Động! (${n} thú)`, 'info');
    }
    if (window.KNG.Audio) window.KNG.Audio.play('ui');
    saveGame(true);
  }
  const KEYBIND_KEY = 'KNG_KEYBINDS';
  const DEFAULT_KEYBINDS = {
    up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', sprint: 'ShiftLeft', sit: 'KeyZ',
    dash: 'Space', fly: 'KeyF', dive: 'KeyC', interact: 'KeyE', skillQ: 'KeyQ', mountSkill: 'KeyR',
    grab: 'KeyG', ammo: 'KeyB', spyglass: 'KeyN', bag: 'KeyI', tech: 'KeyT', tribe: 'KeyL', map: 'KeyM'
  };
  let customKeybinds = Object.assign({}, DEFAULT_KEYBINDS);
  try {
    const rawKb = typeof localStorage !== 'undefined' && localStorage.getItem(KEYBIND_KEY);
    if (rawKb) customKeybinds = Object.assign({}, DEFAULT_KEYBINDS, JSON.parse(rawKb));
  } catch (_) {}
  const getBind = (act) => customKeybinds[act] || DEFAULT_KEYBINDS[act];
  const saveKeybinds = () => { try { localStorage.setItem(KEYBIND_KEY, JSON.stringify(customKeybinds)); } catch (_) {} };
  const fmtKey = (code) => (code || '').replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Shift').replace('Arrow', '↑');
  function applyHudScale() {
    const sc = Math.max(0.8, Math.min(1.2, (state && state.settings && state.settings.hudScale) || 1.0));
    const bl = document.getElementById('hud-bottom-left'), br = document.getElementById('hud-bottom-right');
    if (bl) { bl.style.transformOrigin = 'bottom left'; bl.style.transform = `scale(${sc})`; }
    if (br) { br.style.transformOrigin = 'bottom right'; br.style.transform = `scale(${sc})`; }
  }
  function resolveCreatureCollisions(zone) {
    if (!zone) return;
    const bodies = [];
    (state.pets || []).forEach(pt => {
      if (pt.zoneId !== state.zoneId || pt.hp <= 0 || (state.mounted && state.activePet && state.activePet.uid === pt.uid)) return;
      const sp = window.KNG.CREATURE_MAP[pt.creatureId] || {};
      const layer = (sp.habitat === 'air' && !pt.resting) ? 'air' : (sp.habitat === 'water' ? 'water' : 'ground');
      const immobile = !!pt.resting;
      const mass = Math.max(1, (sp.sizeTier || 2));
      bodies.push({ ref: pt, r: Math.max(12, getBodyRadius(pt, sp) * 0.72), layer, invMass: immobile ? 0 : 1 / mass });
    });
    (state.entities || []).forEach(e => {
      if (e.dead || e === state.grabbedEntity) return;
      const sp = e.spec || {};
      const layer = (e.habitat === 'air' && !e.sleeping && !e.hackable) ? 'air' : (e.habitat === 'water' ? 'water' : 'ground');
      const immobile = !!(e.sleeping || e.hackable || e.isDummy || e.immovable);
      const mass = Math.max(1, (sp.sizeTier || 2) * (e.isBoss ? 6 : 1));
      bodies.push({ ref: e, r: Math.max(12, getBodyRadius(e, sp) * 0.72), layer, invMass: immobile ? 0 : 1 / mass });
    });
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if (a.layer !== b.layer) continue;
        const totInv = a.invMass + b.invMass;
        if (totInv <= 0) continue;
        const dx = b.ref.x - a.ref.x, dy = b.ref.y - a.ref.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;
        if (dist >= minDist) continue;
        const nx = dist > 0.01 ? dx / dist : 1, ny = dist > 0.01 ? dy / dist : 0;
        const overlap = minDist - dist;
        const pushA = overlap * (a.invMass / totInv), pushB = overlap * (b.invMass / totInv);
        if (a.invMass > 0) {
          a.ref.x = Math.max(40, Math.min(zone.width - 40, a.ref.x - nx * pushA));
          a.ref.y = Math.max(40, Math.min(zone.height - 40, a.ref.y - ny * pushA));
        }
        if (b.invMass > 0) {
          b.ref.x = Math.max(40, Math.min(zone.width - 40, b.ref.x + nx * pushB));
          b.ref.y = Math.max(40, Math.min(zone.height - 40, b.ref.y + ny * pushB));
        }
      }
    }
  }
  let deferredInstallPrompt = null;
  let pwaInstalled = !!(window.matchMedia && (window.matchMedia('(display-mode: fullscreen)').matches || window.matchMedia('(display-mode: standalone)').matches)) || window.navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  function updatePwaInstallUI() {
    const btn = document.getElementById('btn-install-pwa');
    const iosHint = document.getElementById('ios-install-hint');
    if (btn) btn.classList.toggle('hidden', pwaInstalled || !deferredInstallPrompt);
    if (iosHint) iosHint.classList.toggle('hidden', pwaInstalled || !isIOS || !!deferredInstallPrompt);
  }

  async function triggerPwaInstall() {
    if (pwaInstalled) { toast('✅ Game đã được cài trên máy của bạn!', 'good'); return; }
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        const res = await deferredInstallPrompt.userChoice;
        if (res && res.outcome === 'accepted') {
          pwaInstalled = true;
          toast('🎉 Đang cài đặt App Kỷ Nguyên Hoang Dã về máy!', 'good');
        } else {
          toast('Bạn có thể cài App sau trong mục Cài đặt ⚙.', 'info');
        }
      } catch (e) {}
      deferredInstallPrompt = null;
      updatePwaInstallUI();
      if (currentModal === 'settings') openModal('settings');
      return;
    }
    if (isIOS) {
      toast('🍎 Trên Safari: bấm Chia sẻ (⬆️) → "Thêm vào MH chính" để cài App!', 'info');
    } else {
      toast('Mở menu trình duyệt (⋮) → chọn "Cài đặt ứng dụng" / "Thêm vào màn hình chính"!', 'info');
    }
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updatePwaInstallUI();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    pwaInstalled = true;
    updatePwaInstallUI();
    toast('🎉 Đã cài đặt App Kỷ Nguyên Hoang Dã về máy!', 'good');
  });

  function defaultSave() {
    return {
      version: SAVE_VERSION,
      player: {
        name: 'Thợ Săn', heroId: 'hunter', lv: 1, exp: 0, maxExp: (window.KNG.getPlayerExpRequired ? window.KNG.getPlayerExpRequired(1) : 120),
        statPts: 0, techPts: 1,
        stats: { hp: 0, sta: 0, food: 0, oxy: 0, weight: 0, atk: 0, spd: 0, craft: 0 },
        hp: 150, maxHp: 150, sta: 100, maxSta: 100, food: 100, maxFood: 100,
        oxy: 100, maxOxy: 100, craftSpeedMult: 1.0, dotResist: 0,
        shield: 0, gold: 0, score: 0,
        x: 1400, y: 1465, vx: 0, vy: 0, faceX: 1, dir: 'down', aimAngle: 0,
        hitFlash: 0, eatT: 0, statusEffects: {},
        weaponId: 'fists', armorId: null,
        equipSlots: { head: null, chest: null, hands: null, legs: null, feet: null, offhand: null, seal: null },
        qCd: 0, atkCd: 0, dashCd: 0, speedBuff: 0
      },
      zoneId: 'camp',
      hotbar: new Array(10).fill(null),
      unlockedTech: ['w_stone_tools', 'a_cloth', 'tm_blowpipe', 'tl_campfire'],
      tutorialStep: 0,
      unlockedHeroes: ['hunter'],
      ownedWeapons: ['fists'],
      ownedArmors: [],
      weaponRarities: { fists: 'common' },
      armorRarities: {},
      itemDurability: {}, // key: 'w:<id>' | 'a:<id>' -> current durability
      enhancements: {}, // key: 'w:<id>' | 'a:<id>' | 's:<id>' -> { lv: 0..15, substats: [] }
      inv: {}, // Empty-handed start! Punch trees/rocks to gather Wood, Fiber & Stone
      petStance: 'follow', // follow | stay | aggressive | passive
      bedSpawn: null, // { zoneId, x, y }
      pets: [], activePetUid: null, incubating: [], tribe: null,
      mutationSerumCharges: 0,
      campLevels: { tent: 1, forge: 1, workbench: 1, alchemy_table: 1, incubator: 1, vault: 1, bio_hatchery: 1, cryo_depot: 1, mecha_foundry: 1, beacon_tower: 1 },
      smeltQueue: [], smelterFuelSec: 0, smelterFuelMax: 0, smelterFuelType: null, smelterFuelInv: {}, smelterOutput: {},
      flareTimer: 0,
      activatedWaypoints: {}, ruinCrateCd: {},
      vaultStorage: {},
      stationInv: {},
      craftQueue: [],
      bossProgress: {},
      unlockedBossRecipes: [],
      v220Stats: { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 },
      builds: {}, openedChests: {}, bestiary: {}, redeemedCodes: [],
      attendance: { day: 0, lastClaim: '' }, dailyQuests: null,
      settings: { quality: 'high', fps30: false, fpsMode: 'max', showFps: true, giantStepShake: loadGiantStepPref() }
    };
  }

  function ensureDailyQuests(s) {
    if (!s) return;
    const today = new Date().toISOString().slice(0, 10);
    const v250 = window.KNG.V250;
    const needsUpgrade = !s.dailyQuests || s.dailyQuests.date !== today || !Array.isArray(s.dailyQuests.list) || s.dailyQuests.list.length < 6;
    if (needsUpgrade) {
      const oldList = (s.dailyQuests && s.dailyQuests.date === today && Array.isArray(s.dailyQuests.list)) ? s.dailyQuests.list : [];
      const next = (v250 && v250.generateDailyQuests)
        ? v250.generateDailyQuests(today, (s.player && s.player.lv) || 1)
        : { date: today, list: oldList, milestones: { m3: false, m6: false } };
      // Giữ nguyên tiến độ cũ nếu người chơi đã làm nhiệm vụ trong ngày trên bản v2.5.0
      if (oldList.length && Array.isArray(next.list)) {
        oldList.forEach(oq => {
          const hit = next.list.find(nq => nq.id === oq.id);
          if (hit) {
            hit.prog = Math.max(hit.prog || 0, Math.min(hit.goal, oq.prog || 0));
            if (oq.claimed) hit.claimed = true;
          }
        });
      }
      if (s.dailyQuests && s.dailyQuests.date === today && s.dailyQuests.milestones) {
        next.milestones = Object.assign({ m3: false, m6: false }, s.dailyQuests.milestones);
      }
      s.dailyQuests = next;
    } else if (!s.dailyQuests.milestones || typeof s.dailyQuests.milestones !== 'object') {
      s.dailyQuests.milestones = { m3: false, m6: false };
    }
  }

  function migrateSaveV168(merged) {
    if (!merged || typeof merged !== 'object') return merged;
    if (!merged.player || typeof merged.player !== 'object') merged.player = {};
    const p = merged.player;
    p.statPts = Math.max(0, Math.floor(Number(p.statPts) || 0));
    p.maxOxy = Math.max(100, Number(p.maxOxy) || 100);
    p.maxFood = Math.max(100, Number(p.maxFood) || 100);
    if (p.oxy === undefined) p.oxy = p.maxOxy;
    if (p.food === undefined) p.food = p.maxFood;
    merged.revision = Math.max(0, Math.floor(Number(merged.revision) || 0));
    merged.playTimeSeconds = Math.max(0, Number(merged.playTimeSeconds) || 0);
    merged.savedAt = Number(merged.savedAt) || Date.now();
    merged.offlineDirty = !!merged.offlineDirty;
    merged.corpses = Array.isArray(merged.corpses) ? merged.corpses.filter(c => c && c.expiresAt > Date.now()) : [];
    // Ensure 10-slot hotbar via migrateSaveV151 (cleans empty/virtual/0-qty slots to null)
    if (_v151 && _v151.migrateSaveV151) _v151.migrateSaveV151(merged);
    if (!Array.isArray(merged.hotbar) || merged.hotbar.length !== 10) {
      const oldHb = Array.isArray(merged.hotbar) ? merged.hotbar : [];
      merged.hotbar = new Array(10).fill(null);
      for (let i = 0; i < Math.min(10, oldHb.length); i++) merged.hotbar[i] = oldHb[i] || null;
    }
    // Migrate pets: assign diet, ensure PostTameBase / arkBaseStats, clamp non-negative points
    merged.pets = (Array.isArray(merged.pets) ? merged.pets : []).map(pt => {
      if (!pt || typeof pt !== 'object') return pt;
      const sp = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pt.creatureId]) || {};
      if (!pt.diet && window.KNG.getSpeciesDietGroup) pt.diet = window.KNG.getSpeciesDietGroup(sp);
      pt.pendingPts = Math.max(0, Math.floor(Number(pt.pendingPts) || 0));
      pt.statPts = Math.max(0, Math.floor(Number(pt.statPts) || 0));
      pt.maxOxy = Math.max(100, Number(pt.maxOxy) || 100);
      pt.maxFood = Math.max(100, Number(pt.maxFood) || 100);
      if (pt.oxy === undefined) pt.oxy = pt.maxOxy;
      if (pt.food === undefined) pt.food = pt.maxFood;
      if (pt.zoneId === undefined) pt.zoneId = merged.zoneId || 'camp';
      if (pt.anchorX === undefined) pt.anchorX = pt.x || p.x || 0;
      if (pt.anchorY === undefined) pt.anchorY = pt.y || p.y || 0;
      // v1.8.9: Recompute postTameBase for legacy pets & strictly lock base SPEED to 100%
      if (_arkWS && _arkWS.computePostTameBaseARK) {
        const baseLv = pt.tamedBaseLevel || pt.baseLv || pt.lv || 1;
        const needsRebase = !pt.postTameBase || (baseLv > 5 && pt.postTameBase.oxy === 100 && pt.postTameBase.sta <= 230);
        if (needsRebase) {
          const ptb = _arkWS.computePostTameBaseARK(sp, baseLv, pt.eff != null ? pt.eff / 100 : 0.9, pt.imprintPct || (pt.imprinted ? 100 : 0));
          pt.postTameBase = Object.assign({}, ptb);
          pt.arkBaseStats = Object.assign({}, ptb);
        }
        if (sp.spd && pt.arkBaseStats) pt.arkBaseStats.spd = Math.round(Number(sp.spd));
        if (_arkWS.recalculateCreatureStatsARK) _arkWS.recalculateCreatureStatsARK(pt, sp);
      } else if (_arkWS && _arkWS.ensureArkBaseStats) {
        _arkWS.ensureArkBaseStats(pt, sp);
      }
      return pt;
    });
    if (window.KNG.V250 && typeof window.KNG.V250.migrateLegacyBossProgress === 'function') {
      window.KNG.V250.migrateLegacyBossProgress(merged);
    }
    merged.version = SAVE_VERSION;
    return merged;
  }
  window.KNG.migrateSaveV168 = migrateSaveV168;
  window.KNG.migrateSaveV170 = migrateSaveV168;

  function sanitizeSessionTimers(targetState) {
    if (!targetState || typeof targetState !== 'object') return;
    if (targetState.player && typeof targetState.player === 'object') {
      targetState.player.lastStaUseAt = -99;
      targetState.player.lastDamagedAt = -99;
      targetState.player.lastCombatAt = -99;
      delete targetState.player.lastAttacker;
    }
    if (Array.isArray(targetState.pets)) {
      targetState.pets.forEach(pt => {
        if (!pt || typeof pt !== 'object') return;
        pt.lastStaUseAt = -99;
        pt.lastDamagedAt = -99;
        pt.lastCombatAt = -99;
        delete pt.lastAttacker;
      });
    }
  }

  function hatchIncubatingEgg(idx) {
    if (!state || !Array.isArray(state.incubating)) return false;
    const eg = state.incubating[idx];
    if (!eg) return false;
    if (Date.now() < (eg.endsAt || 0)) {
      const rem = Math.max(1, Math.ceil(((eg.endsAt || 0) - Date.now()) / 1000));
      toast(`🥚 Trứng cần thêm ${rem}s nữa để nở!`, 'info');
      return false;
    }
    const sp = window.KNG.CREATURE_MAP[eg.creatureId];
    if (!sp) return false;
    state.incubating.splice(idx, 1);
    const lv = eg.eggLevel || Math.max(1, Math.min(sp.lvMax, state.player.lv));
    spawnParticles(state.player.x + 28, state.player.y + 8, 'shell', 12, '#fff9e6');
    if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('egg-hatch', state.player.x + 28, state.player.y + 8, { scale: 1.05, palette: 'gold' });
    const newPet = addTamedPet(sp, lv, eg.element || null, 'Ấp Trứng (Hãy Imprint +20%!)', 1.0, true, { inheritedStats: eg.inheritedStats, inheritedMutations: eg.inheritedMutations, mutated: eg.mutated });
    if (newPet && window.KNG.ArkStatMutationV222) {
      window.KNG.ArkStatMutationV222.rollAndApplyHatchMutations(newPet, eg, state, { toast, logChat });
    }
    saveGame(true);
    updateHUD();
    return true;
  }

  function loadSave() {
    const cloneItemMap = (obj) => {
      const out = {};
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
      Object.keys(obj).forEach(k => {
        const v = Number(obj[k]);
        if (Number.isFinite(v) && v > 0) out[k] = v;
      });
      return out;
    };
    const cloneStationInv = (obj) => {
      const out = {};
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
      Object.keys(obj).forEach(stKey => {
        const sub = obj[stKey];
        if (sub && typeof sub === 'object' && !Array.isArray(sub)) {
          out[stKey] = cloneItemMap(sub);
        }
      });
      return out;
    };
    const cloneDeepSafe = (val, fallback) => {
      try { return JSON.parse(JSON.stringify(val)); } catch (_) { return fallback; }
    };
    try {
      const parseSafe = (k) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (_) { return null; } };
      const primary = parseSafe(SAVE_KEY);
      const backup = parseSafe(SAVE_KEY + '_bak');
      let parsed = primary;
      if (window.KNG.Auth && window.KNG.Auth.reconcileOfflineOnlineSave) {
        parsed = window.KNG.Auth.reconcileOfflineOnlineSave(primary, backup).winner;
      } else {
        parsed = primary || backup;
      }
      if (!parsed || typeof parsed !== 'object') return defaultSave();
      const base = defaultSave();
      const merged = Object.assign(base, parsed);
      merged.player = Object.assign(base.player, parsed.player || {});
      merged.player.stats = Object.assign(base.player.stats, (parsed.player && parsed.player.stats) || {});
      if (!window.KNG.ZONES[merged.zoneId]) merged.zoneId = 'camp';
      if (!window.KNG.HEROES.some(h => h.id === merged.player.heroId)) merged.player.heroId = 'hunter';
      merged.inv = cloneItemMap(parsed.inv);
      merged.campLevels = Object.assign(base.campLevels, parsed.campLevels || {});
      merged.activatedWaypoints = Object.assign({}, parsed.activatedWaypoints || {});
      merged.ruinCrateCd = Object.assign({}, parsed.ruinCrateCd || {});
      merged.vaultStorage = cloneItemMap(parsed.vaultStorage);
      merged.bossProgress = (parsed.bossProgress && typeof parsed.bossProgress === 'object') ? Object.assign({}, parsed.bossProgress) : {};
      merged.unlockedBossRecipes = Array.isArray(parsed.unlockedBossRecipes) ? parsed.unlockedBossRecipes.slice() : [];
      merged.v220Stats = Object.assign(
        { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 },
        (parsed.v220Stats && typeof parsed.v220Stats === 'object') ? parsed.v220Stats : {}
      );
      if (!Array.isArray(merged.v220Stats.visitedZones)) merged.v220Stats.visitedZones = ['camp'];
      merged.stationInv = cloneStationInv(parsed.stationInv);
      merged.craftQueue = Array.isArray(parsed.craftQueue) ? cloneDeepSafe(parsed.craftQueue, []) : [];
      merged.smeltQueue = Array.isArray(parsed.smeltQueue) ? cloneDeepSafe(parsed.smeltQueue, []) : [];
      merged.smelterFuelSec = Math.max(0, Number(parsed.smelterFuelSec) || 0);
      merged.smelterFuelMax = Math.max(0, Number(parsed.smelterFuelMax) || 0);
      merged.smelterFuelType = parsed.smelterFuelType || null;
      merged.smelterFuelInv = cloneItemMap(parsed.smelterFuelInv);
      merged.smelterOutput = cloneItemMap(parsed.smelterOutput);
      merged.builds = (parsed.builds && typeof parsed.builds === 'object' && !Array.isArray(parsed.builds)) ? cloneDeepSafe(parsed.builds, {}) : {};
      merged.enhanceJob = (parsed.enhanceJob && typeof parsed.enhanceJob === 'object') ? cloneDeepSafe(parsed.enhanceJob, null) : null;
      merged.dummyPos = (parsed.dummyPos && typeof parsed.dummyPos.x === 'number') ? parsed.dummyPos : { x: 1400, y: 1650 };
      merged.droppedItems = Array.isArray(parsed.droppedItems) ? parsed.droppedItems.filter(b => b && b.expiresAt > Date.now()) : [];
      merged.gmInstantCraft = !!parsed.gmInstantCraft;
      merged.mutationSerumCharges = Math.max(0, Math.floor(Number(parsed.mutationSerumCharges) || 0));
      merged.itemDurability = (parsed.itemDurability && typeof parsed.itemDurability === 'object' && !Array.isArray(parsed.itemDurability)) ? Object.assign({}, parsed.itemDurability) : {};
      merged.enhancements = Object.assign({}, parsed.enhancements || {});
      merged.settings = Object.assign(base.settings, parsed.settings || {});
      merged.unlockedTech = Array.isArray(parsed.unlockedTech) ? parsed.unlockedTech : ['w_stone_tools', 'a_cloth', 'tm_blowpipe', 'tl_campfire'];
      if (parsed.tutorialStep === undefined) merged.tutorialStep = 0;
      merged.pets = (Array.isArray(parsed.pets) ? parsed.pets : []).map(pt => {
        if (!pt || typeof pt !== 'object') return pt;
        const copy = cloneDeepSafe(pt, pt);
        copy.inv = cloneItemMap(copy.inv);
        if (copy.zoneId === undefined) copy.zoneId = merged.zoneId || 'camp';
        if (copy.anchorX === undefined) copy.anchorX = copy.x || merged.player.x;
        if (copy.anchorY === undefined) copy.anchorY = copy.y || merged.player.y;
        return copy;
      });
      migrateSaveV168(merged);
      sanitizeSessionTimers(merged);
      return merged;
    } catch (e) { return defaultSave(); }
  }

  function saveGame(silent) {
    if (!state) return;
    try {
      state.revision = (Number(state.revision) || 0) + 1;
      state.savedAt = Date.now();
      if (typeof navigator !== 'undefined' && navigator.onLine === false) state.offlineDirty = true;
      const serialized = JSON.stringify({
        version: SAVE_VERSION,
        revision: state.revision,
        savedAt: state.savedAt,
        playTimeSeconds: Math.round((Number(state.playTimeSeconds) || 0) * 10) / 10,
        offlineDirty: !!state.offlineDirty,
        player: state.player, zoneId: state.zoneId,
        hotbar: Array.isArray(state.hotbar) ? state.hotbar.slice(0, 10) : new Array(10).fill(null),
        unlockedTech: state.unlockedTech, tutorialStep: state.tutorialStep || 0, unlockedHeroes: state.unlockedHeroes,
        ownedWeapons: state.ownedWeapons, ownedArmors: state.ownedArmors,
        weaponRarities: state.weaponRarities || {}, armorRarities: state.armorRarities || {},
        petStance: state.petStance || 'follow', bedSpawn: state.bedSpawn || null,
        inv: state.inv, pets: state.pets, activePetUid: state.activePet ? state.activePet.uid : null,
        incubating: state.incubating, tribe: state.tribe || null,
        campLevels: state.campLevels || { tent: 1, forge: 1, workbench: 1, alchemy_table: 1, incubator: 1, vault: 1, bio_hatchery: 1, cryo_depot: 1, mecha_foundry: 1, beacon_tower: 1 },
        activatedWaypoints: state.activatedWaypoints || {}, ruinCrateCd: state.ruinCrateCd || {},
        vaultStorage: state.vaultStorage || {},
        bossProgress: state.bossProgress || {},
        unlockedBossRecipes: Array.isArray(state.unlockedBossRecipes) ? state.unlockedBossRecipes : [],
        v220Stats: state.v220Stats || { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 },
        stationInv: state.stationInv || {},
        craftQueue: state.craftQueue || [],
        smeltQueue: state.smeltQueue || [],
        smelterFuelSec: Math.max(0, Number(state.smelterFuelSec) || 0),
        smelterFuelMax: Math.max(0, Number(state.smelterFuelMax) || 0),
        smelterFuelType: state.smelterFuelType || null,
        smelterFuelInv: state.smelterFuelInv || {},
        smelterOutput: state.smelterOutput || {},
        enhanceJob: state.enhanceJob || null,
        dummyPos: state.dummyPos || { x: 1400, y: 1650 },
        droppedItems: state.droppedItems || [],
        corpses: state.corpses || [],
        gmInstantCraft: !!state.gmInstantCraft,
        mutationSerumCharges: Math.max(0, Math.floor(Number(state.mutationSerumCharges) || 0)),
        itemDurability: state.itemDurability || {},
        enhancements: state.enhancements || {},
        builds: state.builds, openedChests: state.openedChests,
        bestiary: state.bestiary, redeemedCodes: state.redeemedCodes, attendance: state.attendance,
        dailyQuests: state.dailyQuests, settings: state.settings
      });
      localStorage.setItem(SAVE_KEY, serialized);
      try { localStorage.setItem(SAVE_KEY + '_bak', serialized); } catch (_) {}
      if (!silent) toast('Đã lưu tiến trình!', 'good');
    } catch (e) { if (!silent) toast('Lỗi lưu dữ liệu.', 'bad'); }
  }
  window.KNG.saveGameNow = () => saveGame(true);

  function getRarityObj(rid) {
    return (window.KNG.RARITIES || []).find(r => r.id === rid) || { id: 'common', name: 'Thô sơ', color: '#e6e8ec', mult: 1.0 };
  }
  function rollRarity(minIdx) {
    const q = Math.max(0.5, getWorldRates().lootQuality || 1.0);
    const r = Math.pow(Math.random(), 1 / q);
    const arr = window.KNG.RARITIES;
    const idx = r > 0.96 ? 4 : r > 0.86 ? 3 : r > 0.65 ? 2 : r > 0.35 ? 1 : 0;
    return arr[Math.max(minIdx || 0, idx)];
  }
  function getEnh(key) {
    if (!state.enhancements) state.enhancements = {};
    if (!state.enhancements[key]) state.enhancements[key] = { lv: 0, substats: [] };
    return state.enhancements[key];
  }
  function hasSub(key, subId) {
    return ((state.enhancements && state.enhancements[key] && state.enhancements[key].substats) || []).includes(subId);
  }
  function wearEquippedArmor(rawDmg) {
    if (!window.KNG.ArkDurabilityV226 || !state || !state.player) return;
    if (isPlayerImmune() || state.gmGodMode || !rawDmg || rawDmg <= 0) return;
    const p = state.player;
    const eq = p.equipSlots || {};
    const ids = new Set();
    ['head', 'chest', 'hands', 'legs', 'feet'].forEach(k => { if (eq[k]) ids.add(eq[k]); });
    if (p.armorId) ids.add(p.armorId);
    if (!ids.size) return;
    const loss = Math.max(1, Math.min(4, Math.ceil(rawDmg / 28)));
    ids.forEach(armId => {
      window.KNG.ArkDurabilityV226.damageItemDurability('armor', armId, loss, state, {
        toast,
        onBreak: () => { recalcStats(); updateHUD(); }
      });
    });
  }

  function wearWeaponDurability(w, amount) {
    if (!window.KNG.ArkDurabilityV226 || !w || !w.id || w.id === 'fists') return;
    window.KNG.ArkDurabilityV226.damageItemDurability('weapon', w.id, amount || 1, state, { toast });
  }

  function getActiveSaddleKey() {
    if (!state.mounted || !state.activePet) return null;
    const h = state.activePet.habitat;
    return h === 'air' ? 's:saddle_air' : h === 'water' ? 's:saddle_water' : 's:saddle_land';
  }
  function recalcStats() {
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    const eq = p.equipSlots || { head: null, chest: p.armorId || null, hands: null, legs: null, feet: null, offhand: null, seal: null };
    if (!('legs' in eq)) eq.legs = null;
    p.equipSlots = eq;
    // Sum HP, Def, Spd, Heat/Cold Resist & Full-Set 5/5 (+15%) via shared helper
    const armorStats = (typeof window.KNG.computePlayerArmorStats === 'function')
      ? window.KNG.computePlayerArmorStats(p, state)
      : { def: 0, hp: 0, spd: 0, heatResist: 0, coldResist: 0, weight: 0, traits: {}, setCounts: {}, fullSetBonus: false, fullSetId: null, fullSetName: null };
    const sadKey = getActiveSaddleKey();
    const sadLv = sadKey ? getEnh(sadKey).lv : 0;
    const bb = getBestiaryBonuses();
    // Balanced ARK v1.8.9 formulas (Lv.1 -> Lv.100+ -> Lv.220) — NEVER auto-fill current HP/STA!
    const lvNow = p.lv || 1;
    const heroHpPerPt = (hero.perPointGrowth && hero.perPointGrowth.hp) ? hero.perPointGrowth.hp : 10;
    const hpPerPt = lvNow >= 200 ? Math.max(heroHpPerPt, 14) : lvNow >= 100 ? Math.max(heroHpPerPt, 12) : heroHpPerPt;
    const staPerPt = lvNow >= 100 ? 12 : 10;
    const lvBonusHp = Math.max(0, lvNow - 1) * 6;
    const lvBonusDef = Math.min(20, Math.floor(Math.max(0, lvNow - 1) * 0.5));
    const totalArmHp = armorStats.hp || 0;
    const totalArmDef = armorStats.def || 0;
    const totalArmSpd = armorStats.spd || 0;
    p.heatResist = armorStats.heatResist || 0;
    p.coldResist = armorStats.coldResist || 0;
    p.armorSetBonus = armorStats.fullSetBonus ? { id: armorStats.fullSetId, name: armorStats.fullSetName } : null;
    p.armorTraits = armorStats.traits || {};
    p.maxHp = 100 + hero.baseBonus.hp + lvBonusHp + (p.stats.hp || 0) * hpPerPt + totalArmHp + sadLv * 18;
    p.maxSta = 100 + hero.baseBonus.sta + (p.stats.sta || 0) * staPerPt + bb.staBonus;
    p.maxOxy = 100 + (p.stats.oxy || 0) * 20;
    p.maxFood = 100 + (p.stats.food || 0) * 10;
    const atkPct = 100 + (p.stats.atk || 0) * 5;
    p.atk = Math.round((10 + hero.baseBonus.atk) * (atkPct / 100) * bb.atkMult);
    p.def = 2 + lvBonusDef + totalArmDef + sadLv * 2;
    p.totalArmor = (window.KNG.ArkBalance && window.KNG.ArkBalance.getTotalPlayerArmor)
      ? Math.max(p.def, window.KNG.ArkBalance.getTotalPlayerArmor(p, state))
      : p.def;
    const spdPct = Math.min(175, 100 + (p.stats.spd || 0) * 1.5);
    p.spd = Math.round((205 + hero.baseBonus.spd * 7 + totalArmSpd) * (spdPct / 100));
    p.craftSpeedMult = 1 + (p.stats.craft || 0) * 0.10;
    p.fortitude = (p.stats.fort || 0) * 2;
    p.dotResist = Math.min(0.6, p.fortitude * 0.01);
    p.hp = Math.min(p.hp !== undefined ? p.hp : p.maxHp, p.maxHp);
    p.sta = Math.min(p.sta !== undefined ? p.sta : p.maxSta, p.maxSta);
    p.food = Math.min(p.food !== undefined ? p.food : p.maxFood, p.maxFood);
    p.oxy = Math.min(p.oxy === undefined ? p.maxOxy : p.oxy, p.maxOxy);
  }

  function computeArkMitigatedPlayerDmg(rawDmg, opts) {
    const p = state.player;
    const totArm = (window.KNG.ArkBalance && window.KNG.ArkBalance.getTotalPlayerArmor)
      ? Math.max(p.def || 0, window.KNG.ArkBalance.getTotalPlayerArmor(p, state))
      : (p.totalArmor || p.def || 0);
    let base = (window.KNG.ArkBalance && window.KNG.ArkBalance.computeDamageTaken)
      ? window.KNG.ArkBalance.computeDamageTaken(rawDmg, totArm, Object.assign({ statusEffects: p.statusEffects }, opts))
      : Math.max(1, Math.round(rawDmg * (100 / (100 + ((p.statusEffects && p.statusEffects.acid) ? totArm * 0.6 : totArm)))));
    if (window.KNG.ArkCreatureSkillsV222) {
      base = Math.max(1, Math.round(base * window.KNG.ArkCreatureSkillsV222.getActorDrMult(p)));
      base = window.KNG.ArkCreatureSkillsV222.absorbWithSkillShield(p, base);
    }
    return base;
  }

  function computeArkMitigatedPetDmg(pet, rawDmg, opts) {
    if (!pet) return Math.max(1, Math.round(rawDmg));
    const totArm = (window.KNG.ArkBalance && window.KNG.ArkBalance.getTotalCreatureArmor)
      ? window.KNG.ArkBalance.getTotalCreatureArmor(pet, opts)
      : (pet.saddle ? 25 : 0);
    const hasImprint = !!(opts && opts.imprintRiderBonus) || !!(state.mounted && state.activePet === pet && pet.imprinted);
    let taken = (window.KNG.ArkBalance && window.KNG.ArkBalance.computeDamageTaken)
      ? window.KNG.ArkBalance.computeDamageTaken(rawDmg, totArm, Object.assign({ statusEffects: pet.statusEffects, imprintRiderBonus: hasImprint }, opts))
      : Math.max(1, Math.round(rawDmg * (100 / (100 + totArm)) * (hasImprint ? 0.70 : 1)));
    if (window.KNG.ArkCreatureSkillsV222) {
      taken = Math.max(1, Math.round(taken * window.KNG.ArkCreatureSkillsV222.getActorDrMult(pet)));
      taken = window.KNG.ArkCreatureSkillsV222.absorbWithSkillShield(pet, taken);
    }
    return taken;
  }

  let _lastStaToastAt = 0;
  function toast(msg, kind) {
    const box = document.getElementById('toast-container'); if (!box || !msg) return;
    const text = String(msg);
    const now = performance.now();
    if ((text.indexOf('không đủ Thể lực') !== -1 || text.indexOf('Không đủ Thể lực') !== -1) && (now - _lastStaToastAt < 1500)) {
      return;
    }
    if (text.indexOf('không đủ Thể lực') !== -1 || text.indexOf('Không đủ Thể lực') !== -1) {
      _lastStaToastAt = now;
    }
    const existing = Array.from(box.children).find(el => el._toastMsg === text && (now - (el._toastShownAt || 0) < 2600));
    if (existing) {
      existing._toastCount = (existing._toastCount || 1) + 1;
      existing._toastShownAt = now;
      existing.classList.remove('is-fading');
      existing.textContent = `${text} (×${existing._toastCount})`;
      if (existing._hideTimer) clearTimeout(existing._hideTimer);
      if (existing._removeTimer) clearTimeout(existing._removeTimer);
      existing._hideTimer = setTimeout(() => {
        existing.classList.add('is-fading');
        existing._removeTimer = setTimeout(() => existing.remove(), 220);
      }, 2400);
      return;
    }
    while (box.children.length >= 3) {
      const oldest = box.firstElementChild;
      if (!oldest) break;
      if (oldest._hideTimer) clearTimeout(oldest._hideTimer);
      if (oldest._removeTimer) clearTimeout(oldest._removeTimer);
      oldest.remove();
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el._toastMsg = text;
    el._toastCount = 1;
    el._toastShownAt = now;
    el.textContent = text;
    box.appendChild(el);
    el._hideTimer = setTimeout(() => {
      el.classList.add('is-fading');
      el._removeTimer = setTimeout(() => el.remove(), 220);
    }, 2400);
  }

  function logChat(text, kind) {
    const log = document.getElementById('chat-log'); if (!log) return;
    const d = document.createElement('div'); d.className = 'chat-line ' + (kind || ''); d.textContent = text;
    log.appendChild(d); while (log.children.length > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
    document.getElementById('chat-badge').textContent = String(log.children.length);
  }

  function floater(x, y, text, color) {
    const compact = isTouchUI() || (typeof window !== 'undefined' && window.innerWidth <= 900);
    if (!state.floaters) state.floaters = [];
    const maxF = compact ? 12 : 28;
    while (state.floaters.length >= maxF) state.floaters.shift();
    state.floaters.push({ x, y, text, color: color || '#fff', life: compact ? 0.78 : 0.95, maxLife: compact ? 0.78 : 0.95, vx: (Math.random() - 0.5) * 18, vy: -42, ay: 68, compact });
  }

  function spawnParticles(x, y, kind, count, color) {
    if (!state.particles) state.particles = [];
    const compact = isTouchUI() || (typeof window !== 'undefined' && window.innerWidth <= 900);
    const effCount = compact ? Math.max(2, Math.round((count || 6) * 0.6)) : (count || 6);
    for (let i = 0; i < effCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = kind === 'heart' || kind === 'bubble' ? 18 + Math.random() * 24 : 45 + Math.random() * 95;
      const life = kind === 'heart' ? 1.1 : kind === 'bubble' ? 1.4 : 0.35 + Math.random() * 0.35;
      state.particles.push({
        kind: kind || 'dot', x, y,
        vx: kind === 'heart' || kind === 'bubble' ? (Math.random() - 0.5) * 22 : Math.cos(a) * spd,
        vy: kind === 'heart' || kind === 'bubble' ? -36 - Math.random() * 24 : Math.sin(a) * spd - 35,
        ay: kind === 'heart' || kind === 'bubble' ? -8 : 190,
        size: kind === 'shell' ? 5 : 3 + Math.random() * 2.5,
        color: color || '#fff', life, maxLife: life
      });
    }
    const maxP = compact ? 110 : 220;
    if (state.particles.length > maxP) state.particles.splice(0, state.particles.length - maxP);
  }

  const MAX_INTERACT_DIST = 90;

  function getCreatureRadius(ent, spec) {
    const sp = spec || (ent && (ent.spec || (ent.creatureId && window.KNG.CREATURE_MAP[ent.creatureId]))) || null;
    const propSc = (sp && window.KNG.getSpeciesProportionScale) ? window.KNG.getSpeciesProportionScale(sp) : 1;
    if (sp && window.KNG.getAttackProfile) {
      const br = window.KNG.getAttackProfile(sp).bodyRadius || 18;
      return Math.max(10, Math.min(82, Math.round(br * ((ent && ent.scale) || 1) * propSc)));
    }
    return Math.max(10, Math.min(68, Math.round(18 * ((ent && ent.scale) || (sp && sp.scale) || 1) * propSc)));
  }

  function getBodyRadius(actor, spec) {
    if (!actor) return 14;
    if (actor === state.player) return 14;
    const sp = spec || actor.spec || (actor.creatureId && window.KNG.CREATURE_MAP[actor.creatureId]) || null;
    return getCreatureRadius(actor, sp);
  }

  function getHurtboxRadius(actor, spec) {
    return getBodyRadius(actor, spec);
  }
  function getPhysicsPushRadius(actor, spec) {
    // Keep physical push cylinder compact (~60% of hurtbox) so collisions never shove targets out of bite reach
    return Math.max(9, Math.round(getBodyRadius(actor, spec) * 0.60));
  }
  function isWithinVerticalReach(attacker, target, extraReach) {
    const zA = (attacker && attacker.dropZ) || 0;
    const zB = (target && target.dropZ) || 0;
    return Math.abs(zA - zB) <= 64 + (extraReach || 0);
  }
  function getEdgeDist(a, b, rA, rB) {
    return Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) - rA - rB);
  }
  window.KNG.getHurtboxRadius = getHurtboxRadius;
  window.KNG.getPhysicsPushRadius = getPhysicsPushRadius;
  window.KNG.getEdgeDist = getEdgeDist;
  window.KNG.isWithinVerticalReach = isWithinVerticalReach;

  function getMouthOrigin(actor, spec, ang) {
    const R = window.KNG.Render;
    const dir = (actor && actor.dir) || (Math.cos(ang) >= 0 ? 'right' : 'left');
    if (R && typeof R.getCreatureAnchor === 'function' && actor && spec) {
      try {
        const ma = R.getCreatureAnchor(actor, spec, 'mouthAnchor', dir);
        if (ma && Number.isFinite(ma.x) && Number.isFinite(ma.y)) return { x: ma.x, y: ma.y };
        const ha = R.getCreatureAnchor(actor, spec, 'headAnchor', dir);
        if (ha && Number.isFinite(ha.x) && Number.isFinite(ha.y)) return { x: ha.x + Math.cos(ang) * 14, y: ha.y + Math.sin(ang) * 10 };
      } catch (_) {}
    }
    const r = getBodyRadius(actor, spec);
    return { x: actor.x + Math.cos(ang) * (r * 0.9), y: actor.y - 12 + Math.sin(ang) * (r * 0.55) };
  }

  // Tightened Anatomical Melee Hitboxes:
  // bite/peck: mouthAnchor, 16-22/26-36px, ±40°
  // claw/pincer: 24-42px, ±58°
  // tail_whip/slam: rear rump pos - dirVec*r*0.85, 150° (±75°)
  // stomp: under front feet, 34-56px
  // horn_gore/sting_jab: strict tip, ±35°
  function getMeleeStrikeOrigin(actor, spec, ang, move) {
    const bodyR = getBodyRadius(actor, spec);
    const tier = (spec && spec.sizeTier) || 2;
    const fx = (move && move.fx) || '';
    const style = (move && move.style) || '';
    const isTail = !!(move && (style === 'tail_whip' || move.rearSweep || fx.startsWith('tail_')));
    if (isTail) {
      return {
        x: actor.x - Math.cos(ang) * bodyR * 0.85,
        y: actor.y - Math.sin(ang) * bodyR * 0.85,
        isTail: true,
        hitRadius: tier >= 3 ? 48 : 36,
        halfArc: 75 * Math.PI / 180
      };
    }
    if (fx === 'ground_crack' || fx === 'stomp' || style === 'stomp') {
      return {
        x: actor.x + Math.cos(ang) * bodyR * 0.45,
        y: actor.y + Math.sin(ang) * bodyR * 0.45,
        isTail: false,
        hitRadius: tier >= 3 ? 54 : 36,
        halfArc: Math.PI
      };
    }
    if (fx === 'horn_v' || fx === 'sting_jab' || style === 'horn_ram') {
      const mo = getMouthOrigin(actor, spec, ang);
      return {
        x: mo.x + Math.cos(ang) * 8,
        y: mo.y + Math.sin(ang) * 8,
        isTail: false,
        hitRadius: tier <= 1 ? 22 : tier === 2 ? 30 : 38,
        halfArc: 35 * Math.PI / 180
      };
    }
    if (fx === 'claw' || fx === 'pincer' || fx === 'paw_slam') {
      return {
        x: actor.x + Math.cos(ang) * (bodyR * 0.92),
        y: actor.y + Math.sin(ang) * (bodyR * 0.82),
        isTail: false,
        hitRadius: tier <= 1 ? 24 : tier === 2 ? 34 : 42,
        halfArc: 58 * Math.PI / 180
      };
    }
    // bite / peck default
    const mo = getMouthOrigin(actor, spec, ang);
    return {
      x: mo.x,
      y: mo.y,
      isTail: false,
      hitRadius: tier <= 1 ? 20 : tier === 2 ? 28 : 36,
      halfArc: 40 * Math.PI / 180
    };
  }

  // Route loot into pet's separate ARK inventory (with weight cap) or player bag
  function routeLoot(itemId, qty, petRef, fxX, fxY, silent) {
    if (petRef && window.KNG.Taming && window.KNG.Taming.addItemToPet) {
      const sp = window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[petRef.creatureId];
      const res = window.KNG.Taming.addItemToPet(petRef, sp, itemId, qty);
      if (res.added > 0 && fxX !== undefined && !silent) {
        const nm = (window.KNG.ITEMS[itemId] && window.KNG.ITEMS[itemId].name) || itemId;
        floater(fxX, fxY - 24, `🐾 +${res.added} ${nm}`, '#9ef7c8');
      }
      if (res.full && state.time - (state._lastPetFullToast || -9) > 4) {
        state._lastPetFullToast = state.time;
        toast(`🐾 Kho đồ ${petRef.name || 'thú'} đã đầy tải!`, 'info');
      }
      return res;
    }
    addItem(itemId, qty);
    return { added: qty, full: false };
  }

  // 3-Whisker Obstacle Steering (-35°, 0°, +35° + ±65° fallback) so creatures curve cleanly around rocks/trees/cliffs
  function steerAroundObstacles(zone, x, y, desiredAng, stepDist, moveOpts) {
    if (!zone || (moveOpts && moveOpts.flying)) return desiredAng;
    const look = Math.max(46, stepDist * 6);
    const elevNow = (state.terrain && state.terrain.getElevation) ? state.terrain.getElevation(x, y) : 0;
    const canClimb = !!(moveOpts && moveOpts.canClimb);
    const isClear = (a) => {
      const tx = x + Math.cos(a) * look, ty = y + Math.sin(a) * look;
      if (tx < 36 || tx > zone.width - 36 || ty < 36 || ty > zone.height - 36) return false;
      const col = collidesAt(zone, tx, ty, moveOpts);
      if (col && col.hit) return false;
      if (!canClimb && state.terrain && state.terrain.getElevation) {
        const eNext = state.terrain.getElevation(tx, ty);
        if (eNext - elevNow >= 2) return false;
      }
      return true;
    };
    const offsets = [0, -0.61, 0.61, -1.13, 1.13]; // 0°, ±35°, ±65°
    for (let i = 0; i < offsets.length; i++) {
      if (isClear(desiredAng + offsets[i])) return desiredAng + offsets[i];
    }
    return desiredAng;
  }

  // Boids separation force using compact physicsPushRadius (~60% of hurtbox) so targets stay within melee reach
  function computeSeparation(actor, pool, minDist) {
    let sx = 0, sy = 0;
    const rA = getPhysicsPushRadius(actor, actor && actor.spec);
    for (let i = 0; i < (pool || []).length; i++) {
      const o = pool[i];
      if (!o || o === actor || o.dead || o.sleeping || o.hackable) continue;
      const dx = actor.x - o.x, dy = actor.y - o.y;
      const d = Math.hypot(dx, dy);
      const md = Math.min(minDist || 54, Math.max(24, rA + getPhysicsPushRadius(o, o.spec)));
      if (d > 0.1 && d < md) {
        const push = (md - d) / md;
        sx += (dx / d) * push; sy += (dy / d) * push;
      }
    }
    return { x: sx, y: sy };
  }

  let arkTransferMult = 1;

  function ensurePetStamina(pet, spec) {
    if (!pet) return;
    const sp = spec || window.KNG.CREATURE_MAP[pet.creatureId] || {};
    if (!pet.maxSta || pet.maxSta < 40) {
      pet.maxSta = 140 + (sp.sizeTier || 2) * 30 + ((pet.stats && pet.stats.sta) || 0) * 25;
      pet.sta = pet.maxSta;
    }
    if (pet.sta === undefined || Number.isNaN(pet.sta)) pet.sta = pet.maxSta;
  }

  function flashStaBar() {
    const bar = document.getElementById('bar-sta');
    if (!bar) return;
    bar.classList.remove('sta-warn-flash');
    void bar.offsetWidth;
    bar.classList.add('sta-warn-flash');
  }

  function getSpecialStaCost(spSkill, pet) {
    if (!spSkill) return 10;
    const maxS = (pet && pet.maxSta) || 180;
    return Math.max(18, Math.min(spSkill.staCost || 30, Math.round(maxS * 0.18)));
  }

  // Combo move FX (Primary 1-2 Combo + Rear Sweep) — crisp pixel FX per anatomical move
  function spawnComboMoveFX(move, attacker, spec, ang, fxX, fxY, col) {
    const ax = attacker ? attacker.x : fxX, ay = attacker ? attacker.y : fxY;
    switch (move.fx) {
      case 'bite': {
        const mOrig = attacker ? getMouthOrigin(attacker, spec, ang) : { x: fxX, y: fxY };
        state.fx.push({ kind: 'bite', x: (mOrig.x + fxX) * 0.5, y: (mOrig.y + fxY) * 0.5, color: '#ffffff', life: 0.24, maxLife: 0.24 });
        break;
      }
      case 'claw': state.fx.push({ kind: 'claw', x: fxX, y: fxY, color: col, life: 0.25, maxLife: 0.25 }); break;
      case 'paw_slam':
        state.fx.push({ kind: 'claw', x: fxX, y: fxY, color: col, life: 0.25, maxLife: 0.25 });
        state.fx.push({ kind: 'ground_crack', x: fxX, y: fxY + 10, r: 50, color: '#d9c5a0', life: 0.36, maxLife: 0.36 });
        break;
      case 'tail_arc': state.fx.push({ kind: 'tail_arc', x: ax, y: ay - 6, r: 70, ang, color: col, lineW: 11, life: 0.28, maxLife: 0.28 }); break;
      case 'tail_stomp':
        state.fx.push({ kind: 'tail_arc', x: ax, y: ay - 6, r: 84, ang, color: col, lineW: 12, life: 0.3, maxLife: 0.3 });
        state.fx.push({ kind: 'ground_crack', x: ax, y: ay + 6, r: 58, color: '#d9c5a0', life: 0.38, maxLife: 0.38 });
        break;
      case 'tail_club':
        state.fx.push({ kind: 'tail_arc', x: ax, y: ay - 6, r: 80, ang, color: col, lineW: 12, life: 0.3, maxLife: 0.3 });
        state.fx.push({ kind: 'ground_crack', x: fxX, y: fxY + 10, r: 52, color: '#d9c5a0', life: 0.36, maxLife: 0.36 });
        break;
      case 'horn_v': state.fx.push({ kind: 'horn_v', x: fxX, y: fxY, r: 44, ang, color: col, life: 0.25, maxLife: 0.25 }); break;
      case 'ground_crack': state.fx.push({ kind: 'ground_crack', x: fxX, y: fxY + 10, r: 56, color: '#d9c5a0', life: 0.38, maxLife: 0.38 }); break;
      case 'pincer': state.fx.push({ kind: 'pincer', x: fxX, y: fxY, r: 30, ang, color: col, life: 0.24, maxLife: 0.24 }); break;
      case 'sting_jab': state.fx.push({ kind: 'sting_jab', x: fxX, y: fxY, r: 44, ang, color: col, venomArc: !!move.venomArc, life: 0.24, maxLife: 0.24 }); break;
      case 'tongue_whip': {
        const mo = attacker ? getMouthOrigin(attacker, spec, ang) : { x: fxX, y: fxY };
        state.fx.push({ kind: 'tongue_whip', x: mo.x, y: mo.y, tx: fxX + Math.cos(ang) * (move.reachBonus || 30), ty: fxY + Math.sin(ang) * (move.reachBonus || 30), color: '#ff6f9a', life: 0.26, maxLife: 0.26 });
        break;
      }
      case 'wing_buffet': state.fx.push({ kind: 'wing_buffet', x: fxX, y: fxY, r: 46, ang, color: '#e8fbff', life: 0.3, maxLife: 0.3 }); break;
      case 'mecha_spark': state.fx.push({ kind: 'mecha_spark', x: fxX, y: fxY, r: 50, ang, color: '#00f7ff', life: 0.24, maxLife: 0.24 }); break;
      default: state.fx.push({ kind: 'slash', x: fxX, y: fxY, r: 42, ang, color: col, life: 0.22, maxLife: 0.22 });
    }
    if (move.shake && attacker && Math.hypot(ax - state.player.x, ay - state.player.y) < 520) {
      state.camShake = Math.max(state.camShake || 0, move.shake);
    }
  }

  function spawnAnatomicalFX(attacker, spec, ang, tx, ty, move) {
    const prof = (window.KNG.getAttackProfile && window.KNG.getAttackProfile(spec)) || { attackStyle: 'bite_crunch', meleeReach: 48, bodyRadius: 20, projColor: '#fff6b8' };
    if (move && move.fx) {
      const mStyle = move.style || prof.attackStyle || 'bite_crunch';
      if (attacker) { attacker.lungeT = 1.0; attacker.lungeAng = ang; attacker.attackStyle = mStyle; }
      const mCol = prof.projColor || (spec && spec.accent) || '#fff6b8';
      const mx = tx !== undefined ? tx : ((attacker ? attacker.x : 0) + Math.cos(ang) * ((prof.bodyRadius || 20) + 18));
      const my = ty !== undefined ? ty : ((attacker ? attacker.y : 0) + Math.sin(ang) * ((prof.bodyRadius || 20) + 14) - 8);
      spawnComboMoveFX(move, attacker, spec, ang, mx, my, mCol);
      return mStyle;
    }
    const style = prof.attackStyle || (window.KNG.getAttackStyle ? window.KNG.getAttackStyle(spec) : 'bite_crunch');
    if (attacker) {
      attacker.lungeT = 1.0;
      attacker.lungeAng = ang;
      attacker.attackStyle = style;
    }
    const col = prof.projColor || (spec && spec.accent) || '#fff6b8';
    const fxX = tx !== undefined ? tx : ((attacker ? attacker.x : 0) + Math.cos(ang) * ((prof.bodyRadius || 20) + 18));
    const fxY = ty !== undefined ? ty : ((attacker ? attacker.y : 0) + Math.sin(ang) * ((prof.bodyRadius || 20) + 14) - 8);
    const pfxA = window.KNG.PixelFxVFX;
    if (pfxA) {
      const elemPal = (attacker && attacker.element) || (spec && spec.mecha ? 'aether' : 'default');
      const isBossA = !!(attacker && attacker.isBoss);
      const cProf = pfxA.getCreatureAttackProfile ? pfxA.getCreatureAttackProfile(spec, style, elemPal, isBossA) : { id: 'claw-swipe', palette: elemPal, playbackRate: 1.0, scale: 0.9, windup: 0, impactRatio: 0.25, hitStop: 0, shake: 0 };
      pfxA.spawn(cProf.id, fxX, fxY, {
        angle: ang,
        palette: cProf.palette,
        playbackRate: cProf.playbackRate,
        scale: cProf.scale,
        windup: cProf.windup,
        impactRatio: cProf.impactRatio,
        hitStop: cProf.hitStop,
        shake: cProf.shake,
        state: (cProf.hitStop || cProf.shake) ? state : null
      });
    }
    if (style === 'bite_crunch') {
      const mOrig = attacker ? getMouthOrigin(attacker, spec, ang) : { x: fxX, y: fxY };
      state.fx.push({ kind: 'bite', x: (mOrig.x + fxX) * 0.5, y: (mOrig.y + fxY) * 0.5, color: '#ffffff', life: 0.24, maxLife: 0.24 });
    } else if (style === 'tail_whip') {
      state.fx.push({ kind: 'tail_arc', x: attacker.x, y: attacker.y - 6, r: Math.max(58, (prof.meleeReach || 68) + 8), ang, color: col, lineW: 11, life: 0.28, maxLife: 0.28 });
      if (spec && (spec.id === 'ankylosaurus' || spec.id === 'stego' || spec.id === 'mammoth' || spec.id === 'boss_leviathan')) {
        state.fx.push({ kind: 'ground_crack', x: fxX, y: fxY + 10, r: 52, color: '#d9c5a0', life: 0.36, maxLife: 0.36 });
        state.camShake = Math.max(state.camShake || 0, 0.14);
      }
    } else if (style === 'horn_ram') {
      state.fx.push({ kind: 'horn_v', x: fxX, y: fxY, r: 44, ang, color: col, life: 0.25, maxLife: 0.25 });
      if (attacker && attacker.x !== undefined && !attacker.isStaticMount) {
        const zone = window.KNG.ZONES[state.zoneId];
        if (zone) {
          const mv = moveWithSlide(zone, attacker.x, attacker.y, Math.cos(ang) * 40, Math.sin(ang) * 32, { flying: attacker.habitat === 'air', canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(spec), radius: 14 });
          attacker.x = mv.x; attacker.y = mv.y;
        }
      }
    } else if (style === 'claw_smash') {
      state.fx.push({ kind: 'claw', x: fxX, y: fxY, color: col, life: 0.25, maxLife: 0.25 });
    } else if (style === 'sting_peck') {
      const isVenom = !!(spec && (spec.id === 'emperor_scorp' || spec.id === 'boss_arachne' || spec.id === 'swamp_spider'));
      state.fx.push({ kind: 'sting_jab', x: fxX, y: fxY, r: 44, ang, color: col, venomArc: isVenom, life: 0.22, maxLife: 0.22 });
    } else if (style === 'mecha_strike') {
      state.fx.push({ kind: 'mecha_spark', x: fxX, y: fxY, r: 50, ang, color: '#00f7ff', life: 0.24, maxLife: 0.24 });
    }
    return style;
  }

  function fireCreatureSpecial(caster, spec, element, ang, opts) {
    if (caster && (caster.sleeping || caster.hackable || caster.isSleeping)) return false;
    opts = opts || {};
    const spSkill = opts.overrideSkill || (window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(spec, element));
    if (!spSkill) return false;
    const origin = getMouthOrigin(caster, spec, ang);
    const skillMultRaw = spSkill.dmgMult || 1.25;
    let ambushFactor = 1.0;
    if (opts.petRef && window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.consumeAmbushForSkill) {
      ambushFactor = window.KNG.ArkCreatureSkillsV222.consumeAmbushForSkill(opts.petRef, skillMultRaw, spSkill.capAmbushTotal || 2.4);
    }
    const baseAtk = Math.max(8, Math.round((caster.atk || 20) * skillMultRaw * ambushFactor * (opts.dmgScale || 1)));
    const lockOwner = opts.petRef || caster;
    if (lockOwner) {
      lockOwner.v222SkillCd = Math.max(lockOwner.v222SkillCd || 0, 3.0);
      lockOwner._crossSkillLockUntil = (state.time || 0) + 3.0;
    }
    const fromPlayerPet = !!opts.fromPlayerPet;
    const isWild = !!opts.isWild;
    const attackerId = opts.attackerId || (isWild ? caster.id : caster.uid || 'player');
    const col = spSkill.color || '#2ae8ff';

    const hitTargetDirect = (tgt, dmg, tKind) => {
      if (tKind === 'wild') {
        damageEntity(tgt, dmg, { attackerId, elem: spSkill.status === 'burn' ? 'fire' : spSkill.status === 'frost' ? 'ice' : spSkill.status === 'shock' ? 'lightning' : spSkill.status === 'poison' ? 'poison' : undefined, color: col });
        if (spSkill.status) applyStatus(tgt, spSkill.status, 1, attackerId);
        if (spSkill.status2) applyStatus(tgt, spSkill.status2, 1, attackerId);
        if (spSkill.slow45) tgt.slowTimer = Math.max(tgt.slowTimer || 0, 3.5);
        if (spSkill.knockback && !tgt.isDummy && !tgt.immovable) {
          const ka = Math.atan2(tgt.y - origin.y, tgt.x - origin.x);
          tgt.x += Math.cos(ka) * spSkill.knockback * 0.55; tgt.y += Math.sin(ka) * spSkill.knockback * 0.55;
        }
      } else if (tKind === 'player' && !isPlayerImmune()) {
        const p = state.player;
        wearEquippedArmor(dmg);
        let finalD = computeArkMitigatedPlayerDmg(dmg);
        if (p.shield > 0) { const ab = Math.min(p.shield, finalD); p.shield -= ab; finalD -= ab; }
        p.hp -= finalD; p.hitFlash = 0.1; p.lastDamagedAt = state.time; state.playerHurtTimer = 6;
        floater(p.x, p.y - 36, '-' + finalD, col);
        if (spSkill.status) applyStatus(p, spSkill.status, 1, attackerId);
        if (spSkill.status2) applyStatus(p, spSkill.status2, 1, attackerId);
        if (p.hp <= 0) triggerDeathRespawn();
      } else if (tKind === 'pet') {
        const petD = computeArkMitigatedPetDmg(tgt, dmg);
        if (petD > 0) { tgt.hp -= petD; tgt.hitFlash = 0.12; tgt.lastDamagedAt = state.time; }
        floater(tgt.x, tgt.y - 34, '-' + petD, col);
      }
    };

    const chainFromTarget = (srcX, srcY, skipId, baseChainDmg, count, maxDist) => {
      let prevX = srcX, prevY = srcY, left = count || 2;
      const seen = new Set([skipId]);
      while (left > 0) {
        let best = null, bd = maxDist || 140;
        if (fromPlayerPet) {
          (state.entities || []).forEach(o => {
            if (o.dead || o.sleeping || o.hackable || seen.has(o.id)) return;
            const d = Math.hypot(o.x - prevX, o.y - prevY);
            if (d < bd) { bd = d; best = { ref: o, kind: 'wild', id: o.id }; }
          });
        } else if (isWild) {
          (state.pets || []).forEach(pt => {
            if (pt.zoneId !== state.zoneId || pt.hp <= 0 || seen.has(pt.uid)) return;
            const d = Math.hypot(pt.x - prevX, pt.y - prevY);
            if (d < bd) { bd = d; best = { ref: pt, kind: 'pet', id: pt.uid }; }
          });
          if (!seen.has('player') && Math.hypot(state.player.x - prevX, state.player.y - prevY) < bd) {
            best = { ref: state.player, kind: 'player', id: 'player' };
          }
        }
        if (!best) break;
        seen.add(best.id); left--;
        state.fx.push({ kind: 'lightning_arc', x: prevX, y: prevY, tx: best.ref.x, ty: best.ref.y - 12, color: col, lineW: 3, life: 0.24, maxLife: 0.24 });
        hitTargetDirect(best.ref, Math.round(baseChainDmg * 0.65), best.kind);
        prevX = best.ref.x; prevY = best.ref.y - 12;
      }
    };

    // ===== Biological Signature Physical Skills (no projectiles) =====
    const anchor = opts.chargeOwner || caster;
    const attackerR = getBodyRadius(anchor, spec);
    const selfRef = opts.petRef || caster;
    const zoneSk = window.KNG.ZONES[state.zoneId];
    const forEachFoe = (cx, cy, r, fn) => {
      if (fromPlayerPet) {
        (state.entities || []).forEach(o => {
          const tgtR = getBodyRadius(o, o.spec);
          if (!o.dead && !o.sleeping && !o.hackable && Math.hypot(o.x - cx, o.y - cy) <= r + attackerR + tgtR) fn(o, 'wild');
        });
      } else if (isWild) {
        if (Math.hypot(state.player.x - cx, state.player.y - cy) <= r + attackerR + 14) fn(state.player, 'player');
        (state.pets || []).forEach(pt => {
          const ptR = getBodyRadius(pt, window.KNG.CREATURE_MAP[pt.creatureId]);
          if (pt.zoneId === state.zoneId && pt.hp > 0 && Math.hypot(pt.x - cx, pt.y - cy) <= r + attackerR + ptR) fn(pt, 'pet');
        });
      }
    };
    const pushWild = (tgt, cx, cy, dist) => {
      if (!zoneSk || !tgt || tgt.isBoss) return;
      const ka = Math.atan2(tgt.y - cy, tgt.x - cx);
      const mv = moveWithSlide(zoneSk, tgt.x, tgt.y, Math.cos(ka) * dist, Math.sin(ka) * dist, { flying: tgt.habitat === 'air', radius: 14 });
      tgt.x = mv.x; tgt.y = mv.y;
    };

    if (spSkill.pattern === 'predator_pounce' || spSkill.pattern === 'barrel_roll') {
      const isPounce = spSkill.pattern === 'predator_pounce';
      const owner = opts.chargeOwner || caster;
      owner.chargeState = {
        ang, speed: spSkill.speed || 520, timer: spSkill.dur || 0.34, dur: spSkill.dur || 0.34, elapsed: 0,
        dmg: baseAtk, color: col, knockback: spSkill.knockback || 30, stunDur: 0, slowDur: spSkill.slowDur || 0,
        status: spSkill.status, pounce: isPounce, barrelRoll: !isPounce, peakZ: isPounce ? 28 : 0,
        spec, fromPlayerPet, isWild, attackerId, hitIds: []
      };
      if (selfRef) { selfRef.attackStyle = isPounce ? 'claw_smash' : 'sting_peck'; selfRef.lungeT = 1.0; selfRef.lungeAng = ang; }
      state.fx.push(isPounce
        ? { kind: 'horn_v', x: origin.x, y: origin.y, r: 40, ang, color: col, life: 0.25, maxLife: 0.25 }
        : { kind: 'barrel_roll', x: anchor.x, y: anchor.y - 18, r: 34, ang, color: col, life: 0.35, maxLife: 0.35 });
      return true;
    }

    if (spSkill.pattern === 'wing_gust') {
      const R0 = spSkill.range || 300;
      state.fx.push({ kind: 'wing_buffet', x: anchor.x, y: anchor.y - 10, r: Math.round(R0 * 0.72), ang, color: '#e8fbff', life: 0.44, maxLife: 0.44 });
      state.fx.push({ kind: 'roar', x: anchor.x, y: anchor.y, r: R0 + attackerR, color: '#e8fbff', life: 0.44, maxLife: 0.44 });
      if (selfRef) { selfRef.attackStyle = 'claw_smash'; selfRef.lungeT = 1.0; selfRef.lungeAng = ang; }
      forEachFoe(anchor.x, anchor.y, R0, (t, k) => {
        hitTargetDirect(t, baseAtk, k);
        if (k === 'wild') pushWild(t, anchor.x, anchor.y, (spSkill.knockback || 145) * 0.45);
      });
      return true;
    }

    if (spSkill.pattern === 'earthshaker') {
      const R0 = spSkill.range || 250;
      state.fx.push({ kind: 'earthshaker', x: anchor.x, y: anchor.y, r: R0 + attackerR, color: col, life: 0.52, maxLife: 0.52 });
      state.fx.push({ kind: 'ground_crack', x: anchor.x, y: anchor.y + 6, r: Math.round(R0 * 0.65), color: '#d9c5a0', life: 0.45, maxLife: 0.45 });
      if (window.KNG.PixelFxVFX) {
        const sv = window.KNG.PixelFxVFX.getElementSkillVfx(null, 'earthshaker', !!(selfRef && selfRef.isBoss));
        const fxScale = Math.max(sv.scale || 1, (R0 + attackerR) / 170);
        window.KNG.PixelFxVFX.spawn(sv.id, anchor.x, anchor.y, { scale: fxScale, palette: sv.palette, playbackRate: sv.playbackRate, windup: 0.04, impactRatio: 0.25, state, hitStop: 0.05, shake: 0.28 });
        window.KNG.PixelFxVFX.spawn('earth-spike', anchor.x, anchor.y, { scale: Math.max(1.12, fxScale * 0.9), palette: 'earth', playbackRate: 0.88 });
      }
      if (Math.hypot(anchor.x - state.player.x, anchor.y - state.player.y) < 600) state.camShake = Math.max(state.camShake || 0, 0.28);
      if (selfRef) { selfRef.attackStyle = 'tail_whip'; selfRef.lungeT = 1.0; selfRef.lungeAng = ang; }
      forEachFoe(anchor.x, anchor.y, R0, (t, k) => {
        hitTargetDirect(t, baseAtk, k);
        if (k === 'wild' && !t.isBoss && ((t.spec && t.spec.sizeTier) || 2) <= 2) {
          const stunDur = Math.min(1.6, spSkill.stunDur || 1.2);
          const didStun = (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.applyStun)
            ? window.KNG.ArkCreatureSkillsV222.applyStun(t, stunDur, state)
            : ((t.stunTimer = Math.max(t.stunTimer || 0, stunDur)), true);
          if (didStun) floater(t.x, t.y - 44, '💫 CHOÁNG', '#ffd27d');
        }
      });
      return true;
    }

    if (spSkill.pattern === 'alarm_roar') {
      const R0 = spSkill.range || 260;
      const boostDur = spSkill.speedBoostSec || 5.5;
      if (selfRef) { selfRef.alarmBoostTimer = boostDur; selfRef.alarmBoostMult = spSkill.speedBoostMult || 1.32; selfRef.roarT = 0.6; }
      if (fromPlayerPet && state.player) { state.player.speedBuff = Math.max(state.player.speedBuff || 0, boostDur); }
      state.fx.push({ kind: 'roar', x: anchor.x, y: anchor.y, r: Math.max(R0, 320), color: col, life: 0.6, maxLife: 0.6 });
      let spotted = 0;
      forEachFoe(anchor.x, anchor.y, 520, (t, k) => {
        if (k === 'wild') {
          if (t._v222 && t._v222.stealthTimer > 0) t._v222.stealthTimer = 0;
          t.intimidated = Math.max(t.intimidated || 0, 4.0);
          spotted++;
          if (Math.hypot(t.x - anchor.x, t.y - anchor.y) <= R0) {
            hitTargetDirect(t, baseAtk, k);
            pushWild(t, anchor.x, anchor.y, 55);
          }
        }
      });
      if (fromPlayerPet) floater(anchor.x, anchor.y - 46, `📣 +Tốc chạy • Quét ${spotted} địch!`, col);
      return true;
    }

    if (spSkill.pattern === 'tranq_tongue') {
      const R0 = spSkill.range || 185;
      let best = null, bd = R0 + attackerR + 30;
      forEachFoe(origin.x, origin.y, R0, (t, k) => {
        if (k !== 'wild') { hitTargetDirect(t, baseAtk, k); return; }
        const d = Math.hypot(t.x - origin.x, t.y - origin.y);
        if (d < bd) { bd = d; best = t; }
      });
      if (best) {
        state.fx.push({ line: true, x: origin.x, y: origin.y - 6, tx: best.x, ty: best.y - 10, color: '#ff7aa2', lineW: 5, life: 0.22, maxLife: 0.22 });
        hitTargetDirect(best, baseAtk, 'wild');
        best.slowTimer = Math.max(best.slowTimer || 0, spSkill.slowSec || 2.8);
        if (!best.isBoss && !best.mecha && !best.dead) {
          const tAdd = spSkill.torporAdd || 42;
          best.torpor = Math.min(best.maxTorpor || 100, (best.torpor || 0) + tAdd);
          best.lastTorporAt = state.time;
          floater(best.x, best.y - 44, `💤 +${tAdd} Gây Mê`, '#86efac');
          if (best.torpor >= (best.maxTorpor || 100) && !best.sleeping) {
            best.sleeping = true; best.torporFleeing = false; best.tameProg = best.tameProg || 0; best.tameEff = best.tameEff || 100;
            clearSleepCombatState(best);
            dropTargetsOnEntity(best);
            floater(best.x, best.y - 58, '😴 XỈU!', '#a5f3fc');
          } else {
            syncWildTorporFlee(best, origin);
          }
        }
      } else {
        state.fx.push({ line: true, x: origin.x, y: origin.y - 6, tx: origin.x + Math.cos(ang) * R0, ty: origin.y + Math.sin(ang) * R0, color: '#ff7aa2', lineW: 4, life: 0.18, maxLife: 0.18 });
      }
      return true;
    }

    if (spSkill.pattern === 'tail_knockback') {
      const R0 = spSkill.range || 145;
      state.fx.push({ kind: 'tail_arc', x: anchor.x, y: anchor.y, r: R0, ang, color: col, life: 0.34, maxLife: 0.34 });
      if (selfRef) { selfRef.attackStyle = 'tail_whip'; selfRef.lungeT = 1.0; selfRef.lungeAng = ang; }
      forEachFoe(anchor.x, anchor.y, R0, (t, k) => {
        hitTargetDirect(t, baseAtk, k);
        if (k === 'wild' && !t.isBoss) {
          pushWild(t, anchor.x, anchor.y, spSkill.knockDist || 145);
          const didStun = (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.applyStun)
            ? window.KNG.ArkCreatureSkillsV222.applyStun(t, spSkill.stunSec || 1.2, state)
            : ((t.stunTimer = Math.max(t.stunTimer || 0, spSkill.stunSec || 1.2)), true);
          if (didStun) floater(t.x, t.y - 44, '💫 CHOÁNG', '#ffd27d');
        }
      });
      return true;
    }

    if (spSkill.pattern === 'apex_roar') {
      const R0 = spSkill.range || 260;
      state.fx.push({ kind: 'roar', x: anchor.x, y: anchor.y, r: R0, color: col, life: 0.6, maxLife: 0.6 });
      if (Math.hypot(anchor.x - state.player.x, anchor.y - state.player.y) < 700) state.camShake = Math.max(state.camShake || 0, 0.28);
      if (selfRef) { selfRef.frenzyTimer = spSkill.frenzyDur || 5.0; selfRef.roarT = 0.65; }
      forEachFoe(anchor.x, anchor.y, R0, (t, k) => {
        if (k === 'wild' && !t.isBoss) {
          t.intimidated = 6; t.fleeTimer = Math.max(t.fleeTimer || 0, ((t.spec && t.spec.sizeTier) || 2) <= 1 ? 2.5 : 0);
          floater(t.x, t.y - 44, '😨 -20% ST', '#ffb866');
        }
      });
      return true;
    }

    if (spSkill.pattern === 'death_roll') {
      const R0 = spSkill.range || 220;
      const hits = spSkill.hits || 3;
      const startZoneId = state.zoneId;
      for (let i = 0; i < hits; i++) {
        setTimeout(() => {
          if (!running || !state || state.zoneId !== startZoneId) return;
          if (!selfRef || selfRef.dead || (selfRef.hp !== undefined && selfRef.hp <= 0)) return;
          state.fx.push({ kind: 'death_roll', x: anchor.x, y: anchor.y - 8, r: Math.round(R0 * 0.65), color: col, life: 0.34, maxLife: 0.34 });
          if (selfRef) { selfRef.attackStyle = 'bite_crunch'; selfRef.lungeT = 1.0; selfRef.lungeAng = ang + i * 2.1; }
          forEachFoe(anchor.x, anchor.y, R0, (t, k) => hitTargetDirect(t, baseAtk, k));
        }, i * 150);
      }
      return true;
    }

    if (spSkill.pattern === 'railgun') {
      if (!state.chargeBeams) state.chargeBeams = [];
      state.chargeBeams.push({
        caster, spec, x: origin.x, y: origin.y, ang, range: spSkill.range || 400, color: col,
        timer: spSkill.chargeTime || 0.35, maxTimer: spSkill.chargeTime || 0.35,
        dmg: baseAtk, knockback: spSkill.knockback || 65, fromPlayerPet, isWild, attackerId, spSkill
      });
      return true;
    }

    if (spSkill.pattern === 'cone_breath') {
      if (!state.breathCones) state.breathCones = [];
      const bRange = spSkill.range || 340;
      const bHalf = spSkill.halfAngle || 0.48;
      state.breathCones.push({
        caster: anchor, x: origin.x, y: origin.y, ang, range: bRange, attackerR,
        halfAngle: bHalf, timer: 0.58, maxTimer: 0.58, tickCd: 0,
        dmg: Math.max(4, Math.round(baseAtk * 0.42)), color: col,
        status: spSkill.status, status2: spSkill.status2, fromPlayerPet, isWild, attackerId
      });
      if (window.KNG.PixelFxVFX) {
        const bElem = spSkill.status === 'frost' ? 'ice' : (spSkill.status === 'poison' || spSkill.status === 'acid') ? 'poison' : 'fire';
        const bv = window.KNG.PixelFxVFX.getElementSkillVfx(bElem, 'breath', !!(selfRef && selfRef.isBoss));
        const bScale = Math.max(bv.scale || 1, bRange / 260);
        window.KNG.PixelFxVFX.spawn(bv.id, origin.x, origin.y, { angle: ang, palette: bv.palette, scale: bScale, life: 0.58 });
      }
      return true;
    }

    if (spSkill.pattern === 'physics_charge') {
      const owner = opts.chargeOwner || caster;
      owner.chargeState = {
        ang, speed: spSkill.speed || 460, timer: spSkill.dur || 0.46,
        dmg: baseAtk, color: col, knockback: spSkill.knockback || 90,
        stunDur: spSkill.stunDur || 0.8, empBurst: !!spSkill.empBurst,
        status: spSkill.status, spec, fromPlayerPet, isWild, attackerId, hitIds: []
      };
      if (state.mounted && owner === state.player && state.activePet) {
        state.activePet.attackStyle = 'horn_ram'; state.activePet.lungeT = 1.0; state.activePet.lungeAng = ang;
      } else {
        caster.attackStyle = 'horn_ram'; caster.lungeT = 1.0; caster.lungeAng = ang;
      }
      state.fx.push({ kind: 'horn_v', x: origin.x, y: origin.y, r: 46, ang, color: col, life: 0.28, maxLife: 0.28 });
      return true;
    }

    if (spSkill.pattern === 'parabolic_lob') {
      const lobDist = Math.min(spSkill.range || 380, opts.targetDist || (spSkill.range || 340) * 0.78);
      const tx = opts.targetX !== undefined ? opts.targetX : (origin.x + Math.cos(ang) * lobDist);
      const ty = opts.targetY !== undefined ? opts.targetY : (origin.y + Math.sin(ang) * lobDist);
      const minLobD = fromPlayerPet ? 18 : 60;
      const dist = Math.max(minLobD, Math.hypot(tx - origin.x, ty - origin.y));
      state.projectiles.push({
        parabolic: true, startX: origin.x, startY: origin.y, targetX: tx, targetY: ty,
        x: origin.x, y: origin.y, vx: 0, vy: 0,
        prog: 0, dur: Math.max(0.45, dist / (spSkill.speed || 420)),
        peakZ: spSkill.peakZ || 68, zHeight: 0, life: 2.0,
        dmg: baseAtk, color: col, radius: spSkill.splashR >= 80 ? 11 : 8,
        elem: spSkill.status === 'burn' ? 'fire' : spSkill.status === 'frost' ? 'ice' : spSkill.status === 'poison' ? 'poison' : undefined,
        status: spSkill.status, status2: spSkill.status2, slow45: !!spSkill.slow45,
        splashR: spSkill.splashR || 64, attackerId, fromWild: isWild, fromPlayerPet, blockByObstacles: false
      });
      return true;
    }

    if (spSkill.pattern === 'aoe_pulse') {
      const R0 = spSkill.range || 310;
      state.fx.push({ kind: 'roar', x: anchor.x, y: anchor.y, r: R0 + attackerR, color: col, life: 0.45, maxLife: 0.45 });
      if (fromPlayerPet) {
        (state.entities || []).forEach(e => {
          const tgtR = getBodyRadius(e, e.spec);
          if (!e.dead && !e.sleeping && !e.hackable && Math.hypot(e.x - anchor.x, e.y - anchor.y) <= R0 + attackerR + tgtR) {
            hitTargetDirect(e, baseAtk, 'wild');
            if (spSkill.chainCount && isTargetWet(e.x, e.y)) chainFromTarget(e.x, e.y - 10, e.id, baseAtk, spSkill.chainCount, spSkill.chainRange || 185);
          }
        });
      } else if (isWild) {
        if (Math.hypot(state.player.x - anchor.x, state.player.y - anchor.y) <= R0 + attackerR + 14) {
          hitTargetDirect(state.player, baseAtk, 'player');
          if (spSkill.chainCount && isTargetWet(state.player.x, state.player.y)) chainFromTarget(state.player.x, state.player.y - 10, 'player', baseAtk, spSkill.chainCount, spSkill.chainRange || 185);
        }
        (state.pets || []).forEach(pt => {
          const ptR = getBodyRadius(pt, window.KNG.CREATURE_MAP[pt.creatureId]);
          if (pt.zoneId === state.zoneId && pt.hp > 0 && Math.hypot(pt.x - anchor.x, pt.y - anchor.y) <= R0 + attackerR + ptR) hitTargetDirect(pt, baseAtk, 'pet');
        });
      }
      return true;
    }

    if (spSkill.pattern === 'lightning_arc') {
      const tx = origin.x + Math.cos(ang) * (spSkill.range || 340);
      const ty = origin.y + Math.sin(ang) * (spSkill.range || 340);
      let endX = tx, endY = ty, hitId = null, wetBoost = false;
      if (fromPlayerPet) {
        let best = null, bd = spSkill.range || 340;
        (state.entities || []).forEach(e => {
          if (e.dead || e.sleeping || e.hackable) return;
          const d = Math.hypot(e.x - origin.x, e.y - origin.y);
          let da = Math.atan2(e.y - origin.y, e.x - origin.x) - ang;
          while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (d <= bd && Math.abs(da) < 0.65) { bd = d; best = e; }
        });
        if (best) {
          endX = best.x; endY = best.y - 12; hitId = best.id; wetBoost = isTargetWet(best.x, best.y);
          hitTargetDirect(best, baseAtk * (wetBoost ? 1.4 : 1), 'wild');
        }
      } else if (isWild) {
        const dP = Math.hypot(state.player.x - origin.x, state.player.y - origin.y);
        if (dP <= (spSkill.range || 340)) {
          endX = state.player.x; endY = state.player.y - 12; hitId = 'player'; wetBoost = isTargetWet(endX, endY);
          hitTargetDirect(state.player, baseAtk * (wetBoost ? 1.35 : 1), 'player');
        }
      }
      state.fx.push({ kind: 'lightning_arc', x: origin.x, y: origin.y, tx: endX, ty: endY, color: col, lineW: 4, life: 0.28, maxLife: 0.28 });
      if (hitId && (wetBoost || spSkill.chainCount)) {
        chainFromTarget(endX, endY, hitId, baseAtk, spSkill.chainCount || 2, spSkill.chainRange || 140);
      }
      return true;
    }

    const spawnProj = (a) => {
      state.projectiles.push({
        x: origin.x, y: origin.y, vx: Math.cos(a) * (spSkill.speed || 540), vy: Math.sin(a) * (spSkill.speed || 540),
        life: (spSkill.range || 320) / (spSkill.speed || 540),
        dmg: baseAtk, color: col, radius: spSkill.splashR ? 8 : 6,
        elem: spSkill.status === 'burn' ? 'fire' : spSkill.status === 'frost' ? 'ice' : spSkill.status === 'shock' ? 'lightning' : spSkill.status === 'poison' ? 'poison' : undefined,
        status: spSkill.status, status2: spSkill.status2, slow45: !!spSkill.slow45, splashR: spSkill.splashR || 0,
        attackerId, fromWild: isWild, fromPlayerPet, blockByObstacles: true
      });
    };

    if (spSkill.pattern === 'cone3') {
      [-0.24, 0, 0.24].forEach(off => spawnProj(ang + off));
    } else if (spSkill.pattern === 'burst3') {
      [0, 110, 220].forEach(delay => setTimeout(() => { if (running) spawnProj(ang + (Math.random() - 0.5) * 0.08); }, delay));
    } else {
      spawnProj(ang);
    }
    return true;
  }

  function triggerMountSpecial(overrideAng) {
    if (!state.mounted || !state.activePet) return;
    const pet = state.activePet;
    const sp = window.KNG.CREATURE_MAP[pet.creatureId];
    if (!sp) return;
    ensurePetStamina(pet, sp);
    if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.tryCastMountedSkill(state, pet, sp, overrideAng !== undefined ? overrideAng : (state.player.aimAngle || 0), getSkillV222Api())) {
      updateHUD();
      return;
    }
    const spSkill = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(sp, pet.element);
    if (spSkill) {
      if ((pet.specialCd || 0) > 0 || (pet._crossSkillLockUntil || 0) > (state.time || 0)) {
        const rem = Math.max(pet.specialCd || 0, (pet._crossSkillLockUntil || 0) - (state.time || 0));
        toast(`⏳ Chiêu đang hồi (${Math.max(0.1, rem).toFixed(1)}s)!`, 'info'); return;
      }
      const cost = getSpecialStaCost(spSkill, pet);
      if (pet.sta < cost) { flashStaBar(); toast(`⚡ ${pet.name} không đủ Thể lực (${Math.round(pet.sta)}/${cost})!`, 'bad'); return; }
      pet.sta = Math.max(0, pet.sta - cost);
      pet.specialCd = spSkill.cd || 6.0;
      pet.specialMaxCd = spSkill.cd || 6.0;
      let aim = overrideAng !== undefined ? overrideAng : (state.player.aimAngle || 0);
      // Friendly quick-aim snap if target is right in front cone (no minRange block for player!)
      if (overrideAng === undefined) {
        const myR = getBodyRadius(state.player, sp);
        let best = null, bd = (spSkill.range || 340) + myR + 40;
        (state.entities || []).forEach(e => {
          if (e.dead || e.sleeping || e.hackable) return;
          const d = Math.hypot(e.x - state.player.x, e.y - state.player.y);
          let da = Math.atan2(e.y - state.player.y, e.x - state.player.x) - aim;
          while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (d <= bd && Math.abs(da) < 0.72) { bd = d; best = e; }
        });
        if (best) aim = Math.atan2(best.y - state.player.y, best.x - state.player.x);
      }
      fireCreatureSpecial({ x: state.player.x, y: state.player.y, dir: state.player.dir, atk: pet.atk, scale: 1, uid: pet.uid }, sp, pet.element, aim, {
        fromPlayerPet: true, attackerId: pet.uid, chargeOwner: state.player, petRef: pet,
        dmgScale: (state.tameAuraTimer > 0 ? 1.8 : 1) * (pet.mateBoost ? 1.15 : 1)
      });
      toast(`${spSkill.icon} ${pet.name}: ${spSkill.name}! (-${cost}⚡)`, 'good');
      updateHUD();
    } else {
      performMountRoar();
    }
  }

  // Secondary signature biological skill for Elemental / Mecha / Dragon mounts (separate cooldown bioCd)
  function triggerMountBioSkill(overrideAng) {
    if (!state.mounted || !state.activePet) return;
    const pet = state.activePet;
    const sp = window.KNG.CREATURE_MAP[pet.creatureId];
    const bio = sp && window.KNG.getCreatureBioSkill && window.KNG.getCreatureBioSkill(sp);
    if (!bio) return;
    ensurePetStamina(pet, sp);
    if ((pet.bioCd || 0) > 0 || (pet._crossSkillLockUntil || 0) > (state.time || 0)) {
      const rem = Math.max(pet.bioCd || 0, (pet._crossSkillLockUntil || 0) - (state.time || 0));
      toast(`⏳ ${bio.name} đang hồi (${Math.max(0.1, rem).toFixed(1)}s)!`, 'info'); return;
    }
    const cost = getSpecialStaCost(bio, pet);
    if (pet.sta < cost) { flashStaBar(); toast(`⚡ ${pet.name} không đủ Thể lực (${Math.round(pet.sta)}/${cost})!`, 'bad'); return; }
    pet.sta = Math.max(0, pet.sta - cost);
    pet.bioCd = bio.cd || 6; pet.bioMaxCd = bio.cd || 6;
    const aim = overrideAng !== undefined ? overrideAng : (state.player.aimAngle || 0);
    fireCreatureSpecial({ x: state.player.x, y: state.player.y, dir: state.player.dir, atk: pet.atk, scale: 1, uid: pet.uid }, sp, pet.element, aim, {
      fromPlayerPet: true, attackerId: pet.uid, chargeOwner: state.player, petRef: pet, overrideSkill: bio,
      dmgScale: (state.tameAuraTimer > 0 ? 1.8 : 1) * (pet.mateBoost ? 1.15 : 1)
    });
    toast(`${bio.icon} ${pet.name}: ${bio.name}! (-${cost}⚡)`, 'good');
    updateHUD();
  }

  // ===== v1.6.8: 2.5D CORPSE SYSTEM, HERBIVORE HARVEST LOCK & TAMED PET PERMADEATH =====
  const CORPSE_ORGANIC_DROPS = new Set(['meat', 'prime_meat', 'cooked_meat', 'hide', 'fur', 'chitin', 'bone', 'feather', 'fish', 'shell', 'venom']);
  function dropCorpseBag(c) {
    if (!c || !c.inv) return false;
    const entries = Object.entries(c.inv).filter(([, q]) => q > 0);
    if (!entries.length) return false;
    if (!Array.isArray(state.droppedItems)) state.droppedItems = [];
    const bagItems = {};
    entries.forEach(([k, q]) => { bagItems[k] = (bagItems[k] || 0) + q; });
    state.droppedItems.push({
      id: 'cbag_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      zoneId: c.zoneId || state.zoneId,
      x: Math.round(c.x), y: Math.round(c.y),
      items: bagItems,
      expiresAt: Date.now() + 300000
    });
    c.inv = {};
    return true;
  }

  function spawnCorpse(opts) {
    if (!state) return null;
    if (!Array.isArray(state.corpses)) state.corpses = [];
    const sp = opts.spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[opts.creatureId]) || {};
    const maxHp = Math.max(40, Math.round(60 + (sp.sizeTier || 2) * 45 + (opts.lv || 1) * 1.5));
    const c = {
      id: 'corpse_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      zoneId: opts.zoneId || state.zoneId,
      x: Math.round(opts.x || 0),
      y: Math.round(opts.y || 0),
      creatureId: opts.creatureId || sp.id || 'raptor',
      spec: sp,
      name: opts.name || sp.name || 'Xác Thú',
      lv: opts.lv || 1,
      dir: opts.dir || 'right',
      scale: opts.scale || 1,
      element: opts.element || null,
      isPetCorpse: !!opts.isPetCorpse,
      isCorpse: true,
      corpse: true,
      corpseHp: maxHp,
      maxCorpseHp: maxHp,
      expiresAt: Date.now() + 150000,
      harvestPool: Object.assign({}, opts.harvestPool || {}),
      inv: Object.assign({}, opts.inv || {})
    };
    state.corpses.push(c);
    if (state.corpses.length > 40) {
      const old = state.corpses.shift();
      dropCorpseBag(old);
    }
    return c;
  }

  function tickCorpses() {
    if (!state || !Array.isArray(state.corpses) || !state.corpses.length) return;
    const now = Date.now();
    for (let i = state.corpses.length - 1; i >= 0; i--) {
      const c = state.corpses[i];
      if (!c || c.corpseHp <= 0 || now >= (c.expiresAt || 0)) {
        dropCorpseBag(c);
        state.corpses.splice(i, 1);
      }
    }
  }

  function harvestCorpse(corpse, dmg, opts) {
    if (!corpse || corpse.corpseHp <= 0) return { blocked: false, dmg: 0, harvested: 0 };
    const o = opts || {};
    const pet = o.pet || (state.mounted ? state.activePet : null);
    const sp = pet ? (window.KNG.CREATURE_MAP[pet.creatureId] || {}) : null;
    // STRICT DIET LOCK: only carnivore & omnivore can bite/harvest corpses (herbivore/passive/mecha blocked!)
    if (pet && sp) {
      const canEat = window.KNG.canSpeciesEatCorpse
        ? window.KNG.canSpeciesEatCorpse(sp)
        : ((sp.diet || 'carn') !== 'herb' && sp.diet !== 'passive' && !sp.mecha);
      if (!canEat) {
        if (!o.silent && state.time - (state._lastHerbCorpseToast || -9) > 1.8) {
          state._lastHerbCorpseToast = state.time;
          toast('⚠ Chỉ thú ăn thịt & ăn tạp mới cạp xác lấy thịt/da!', 'bad');
        }
        if (!o.silent) floater(corpse.x, corpse.y - 26, '🔒 0% Cạo xác!', '#ff7675');
        return { blocked: true, dmg: 0, harvested: 0 };
      }
    }
    const deal = Math.max(8, Math.round(dmg || 24));
    const prevCorpseHp = Math.max(1, corpse.corpseHp);
    const hitFrac = Math.min(1, deal / prevCorpseHp);
    corpse.corpseHp = Math.max(0, corpse.corpseHp - deal);
    const w = getWeapon();
    const wId = (w && w.id) || '';
    const isPick = !pet && (wId === 'stone_pick' || wId === 'iron_pick' || wId.includes('pick') || wId.includes('drill'));
    const isAxeOrBlade = !pet && (wId === 'stone_axe' || wId === 'iron_axe' || wId.includes('axe') || wId.includes('sword') || wId.includes('dagger') || wId.includes('blade'));
    const arkMat = window.KNG.ArkHarvestMatrix;
    const arkCorpseRes = (arkMat && arkMat.computeHarvestResult)
      ? arkMat.computeHarvestResult({
          propKind: 'corpse',
          corpseSpec: corpse.spec || (corpse.creatureId && window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[corpse.creatureId]) || {},
          weapon: w,
          pet: pet || null,
          mountSpec: sp || null,
          nodeSize: 'medium'
        })
      : null;
    if (arkCorpseRes && arkCorpseRes.blocked) {
      if (state.time - (state._lastHerbCorpseToast || -9) > 1.8) {
        state._lastHerbCorpseToast = state.time;
        toast('⚠ ' + arkCorpseRes.reason, 'bad');
      }
      floater(corpse.x, corpse.y - 26, '🔒 0% Cạo xác!', '#ff7675');
      return { blocked: true, dmg: 0, harvested: 0 };
    }
    let harvested = 0;
    const pool = corpse.harvestPool || {};
    Object.keys(pool).forEach(k => {
      if ((pool[k] || 0) <= 0) return;
      const isMeat = k === 'meat' || k === 'prime_meat' || k === 'fish';
      const isHidePart = k === 'hide' || k === 'fur' || k === 'chitin' || k === 'bone' || k === 'feather' || k === 'shell';
      let mult = 1;
      if (isPick && isMeat) mult = 2;
      else if (isAxeOrBlade && isHidePart) mult = 2;
      else if (pet) mult = 2;
      const take = corpse.corpseHp <= 0 ? pool[k] : Math.min(pool[k], Math.max(mult, Math.ceil(pool[k] * hitFrac)));
      pool[k] -= take;
      if (pool[k] <= 0) delete pool[k];
      const wHarvestRate = getWorldRates().harvest;
      const give = Math.max(1, Math.round(take * wHarvestRate));
      if (pet) {
        if (window.KNG.Taming && window.KNG.Taming.addItemToPet) window.KNG.Taming.addItemToPet(pet, sp, k, give);
        else { pet.inv = pet.inv || {}; pet.inv[k] = (pet.inv[k] || 0) + give; }
      } else {
        addItem(k, give);
      }
      harvested += give;
    });
    if (pet && harvested > 0) {
      const healHp = Math.max(2, Math.round((pet.maxHp || 100) * 0.04));
      pet.hp = Math.min(pet.maxHp || 100, (pet.hp || 0) + healHp);
      pet.food = Math.min(pet.maxFood || 100, (pet.food || 0) + 15);
      pet.eatT = 0.65;
      floater(corpse.x, corpse.y - 26, `🍖 +${harvested} (+${healHp} HP)`, '#a5f59d');
    } else if (harvested > 0) {
      floater(corpse.x, corpse.y - 26, `+${harvested} Cạo xác`, '#ffe08a');
    }
    spawnParticles(corpse.x, corpse.y - 8, 'dot', 4, '#e83845');
    if (corpse.corpseHp <= 0) {
      const hadBag = dropCorpseBag(corpse);
      if (hadBag) toast('🎒 Xác đã phân hủy — Yên & đồ rơi xuống Túi Đồ!', 'info');
      state.corpses = (state.corpses || []).filter(x => x !== corpse);
    }
    return { blocked: false, dmg: deal, harvested };
  }

  function harvestNearestCorpse(reach, dmg, opts) {
    if (!state || !Array.isArray(state.corpses) || !state.corpses.length) return false;
    const p = state.player;
    for (let i = 0; i < state.corpses.length; i++) {
      const c = state.corpses[i];
      if (!c || c.zoneId !== state.zoneId || c.corpseHp <= 0) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) <= (reach || 90)) {
        harvestCorpse(c, dmg, opts);
        if (!(state.mounted && state.activePet)) wearWeaponDurability(getWeapon(), 1);
        return true;
      }
    }
    return false;
  }

  function killTamedPetPermanently(pet, reason) {
    if (!pet || pet._permadead) return null;
    pet._permadead = true;
    pet.dead = true;
    pet.hp = 0;
    const sp = window.KNG.CREATURE_MAP[pet.creatureId] || {};
    const px = Math.round(pet.x || state.player.x);
    const py = Math.round(pet.y || state.player.y);
    const pz = pet.zoneId || state.zoneId;
    if (state.activePet && state.activePet.uid === pet.uid) {
      state.mounted = false;
      state.flying = false;
      state.grabbedEntity = null;
      state.activePet = null;
      if (state.player) state.player.respawnShield = Math.max(state.player.respawnShield || 0, 0.8);
    }
    state.pets = (state.pets || []).filter(x => x !== pet);
    // Preserve Saddle + entire pet inventory inside the 2.5D Corpse!
    const corpseInv = {};
    Object.entries(pet.inv || {}).forEach(([k, q]) => { if (q > 0) corpseInv[k] = q; });
    if (pet.saddle) {
      const sadItem = typeof pet.saddle === 'string' && window.KNG.ITEMS[pet.saddle]
        ? pet.saddle
        : (sp.habitat === 'air' ? 'saddle_air' : sp.habitat === 'water' ? 'saddle_water' : 'saddle_land');
      const sadKey = window.KNG.ITEMS[sadItem] ? sadItem : 'saddle_land';
      corpseInv[sadKey] = (corpseInv[sadKey] || 0) + 1;
    }
    const pool = sp.mecha ? { tech_scrap: 3, alloy: 2 } : { meat: 3, hide: 2 };
    const corpse = spawnCorpse({
      zoneId: pz, x: px, y: py, creatureId: pet.creatureId, spec: sp,
      name: pet.name, lv: pet.lv, dir: pet.dir || 'right', scale: pet.scale || 1,
      element: pet.element || null, isPetCorpse: true, harvestPool: pool, inv: corpseInv
    });
    const causeTxt = reason ? ` (${reason})` : '';
    const msg = `💀 [${pet.name} - Cấp ${pet.lv}] của bạn đã tử trận${causeTxt}!`;
    toast(msg, 'bad');
    logChat(msg, 'sys');
    saveGame(true);
    updateHUD();
    return corpse;
  }

  window.KNG.spawnCorpse = spawnCorpse;
  window.KNG.harvestCorpse = harvestCorpse;
  window.KNG.killTamedPetPermanently = killTamedPetPermanently;
  window.KNG.getCorpses = () => (state && state.corpses) || [];

  // ===== v1.6.6: SEPARATED SECONDARY MOUNT ATTACK (Tail Swipe vs Ground Stomp / Horn Ram) =====
  function triggerMountSecondaryAttack(overrideAng) {
    if (!state.mounted || !state.activePet || !window.KNG.getAttackProfile) return;
    const pet = state.activePet;
    const msp = window.KNG.CREATURE_MAP[pet.creatureId];
    if (!msp) return;
    ensurePetStamina(pet, msp);
    if ((pet.atk2Cd || 0) > 0) { toast(`⏳ Đòn phụ đang hồi (${pet.atk2Cd.toFixed(1)}s)!`, 'info'); return; }
    const sec = window.KNG.getCreatureSecondaryProfile ? window.KNG.getCreatureSecondaryProfile(msp) : null;
    const prof = window.KNG.getAttackProfile(msp);
    const cost = sec ? sec.staCost : Math.max(12, Math.round((pet.maxSta || 180) * 0.08));
    if (pet.sta < cost) { flashStaBar(); toast(`⚡ ${pet.name} không đủ Thể lực (${Math.round(pet.sta)}/${cost})!`, 'bad'); return; }
    pet.sta = Math.max(0, pet.sta - cost);
    pet.atk2Cd = sec ? sec.cd : Math.max(1.8, (prof.cd || 1.1) * 1.9);
    pet.atk2MaxCd = pet.atk2Cd;
    const ang = overrideAng !== undefined ? overrideAng : (state.player.aimAngle || 0);
    const p = state.player;
    const myR = getBodyRadius(p, msp);
    const mAtkBase = Math.round(pet.atk * (state.tameAuraTimer > 0 ? 2 : 1) * (pet.mateBoost ? 1.15 : 1) * (sec ? sec.dmgMult : 1.45));
    const mAtk = window.KNG.ArkCreatureSkillsV222 ? Math.round(mAtkBase * window.KNG.ArkCreatureSkillsV222.getActorAtkMult(pet, false, null, state, getSkillV222Api())) : mAtkBase;
    const isTail = sec ? sec.type === 'tail_swipe' : (prof.attackStyle === 'tail_whip');
    const secName = sec ? sec.name : 'Đòn Nặng';
    const secIcon = sec ? sec.icon : '💥';

    if (window.KNG.PixelFxVFX) {
      if (isTail) {
        window.KNG.PixelFxVFX.spawn(sec ? sec.vfxId : 'heavy-cleave', p.x - Math.cos(ang) * (myR * 0.45), p.y - Math.sin(ang) * (myR * 0.45) - 6, {
          angle: ang + Math.PI,
          scale: Math.min(1.8, 1.15 + (msp.sizeTier || 2) * 0.18),
          playbackRate: 0.92,
          palette: (sec && sec.palette) || 'gold',
          hitStop: 0.04,
          shake: (sec && sec.shake) || 0.12,
          state,
          maxConcurrent: 1
        });
      } else {
        window.KNG.PixelFxVFX.spawn('ground-slam', p.x, p.y, {
          scale: Math.min(1.85, 1.1 + (msp.sizeTier || 2) * 0.22),
          playbackRate: 0.82,
          palette: (sec && sec.palette) || 'earth',
          hitStop: 0.05,
          shake: (sec && sec.shake) || 0.16,
          state,
          maxConcurrent: 1
        });
      }
    }
    if (sec && sec.shake) state.camShake = Math.max(state.camShake || 0, sec.shake);

    const maxReach = isTail ? ((sec && sec.reach) || ((prof.meleeReach || 52) + 22)) : ((sec && sec.radius) || (myR + 68));
    const halfArc = isTail ? ((sec && sec.halfArc) || 1.92) : Math.PI;
    const hitCenterAng = isTail ? (ang + Math.PI) : ang;
    let hitAny = false;
    state.entities.forEach(e => {
      if (e.dead) return;
      const tgtR = getBodyRadius(e, e.spec);
      const edgeD = getEdgeDist(p, e, myR, tgtR);
      if (edgeD > maxReach) return;
      if (isTail) {
        let da = Math.atan2(e.y - p.y, e.x - p.x) - hitCenterAng;
        while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > halfArc) return;
      }
      hitAny = true;
      damageEntity(e, mAtk, { attackerId: pet.uid, elem: pet.element, bleed: isTail, color: prof.projColor || '#ffe066' });
      if (!e.isDummy && !e.immovable && !e.isBoss) {
        if (sec && sec.slowDur) e.slowTimer = Math.max(e.slowTimer || 0, sec.slowDur);
        if (sec && sec.stunDur) e.stunTimer = Math.max(e.stunTimer || 0, sec.stunDur);
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        const kb = (sec && sec.knockback) || 48;
        e.x += Math.cos(ka) * kb; e.y += Math.sin(ka) * kb;
      }
    });
    // Tail specialists like Ankylo / Mecha-Stego can harvest minerals with Tail Swipe
    if (!hitAny && isTail) {
      if (!harvestNearestCorpse(Math.min(125, maxReach + myR * 0.6), 38)) {
        harvestNearby(Math.min(125, maxReach + myR * 0.6), 38);
      }
    }
    floater(p.x, p.y - 52, `${secIcon} ${secName}!`, '#ffe08a');
    updateHUD();
  }

  // ===== v1.4.0: GROUND DROPPED LOOT BAGS (300s expiry, auto-merge 48px) =====
  function dropItemToGround(fromInv, itemId, qty) {
    if (!fromInv || !itemId || (fromInv[itemId] || 0) <= 0) return false;
    const amt = Math.min(fromInv[itemId], Math.max(1, Math.floor(qty || 1)));
    fromInv[itemId] -= amt;
    if (fromInv[itemId] <= 0) delete fromInv[itemId];
    if (!Array.isArray(state.droppedItems)) state.droppedItems = [];
    const ang = state.player.aimAngle || 0;
    const dx = state.player.x + Math.cos(ang) * 34;
    const dy = state.player.y + Math.sin(ang) * 34;
    const near = state.droppedItems.find(b => b && b.zoneId === state.zoneId && Math.hypot(b.x - dx, b.y - dy) <= 48);
    const spoilMs = Math.round(300000 * Math.max(0.5, getWorldRates().spoilTime));
    if (near) {
      near.items[itemId] = (near.items[itemId] || 0) + amt;
      near.expiresAt = Date.now() + spoilMs;
      delete near.itemId;
    } else {
      state.droppedItems.push({
        id: 'drop_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        zoneId: state.zoneId, x: Math.round(dx), y: Math.round(dy),
        itemId, items: { [itemId]: amt }, expiresAt: Date.now() + spoilMs
      });
    }
    const nm = (window.KNG.ITEMS[itemId] && window.KNG.ITEMS[itemId].name) || itemId;
    floater(dx, dy - 18, `↓ Vứt x${amt} ${nm}`, '#ffd37a');
    saveGame(true);
    return true;
  }

  function pickupNearestDrop() {
    if (!Array.isArray(state.droppedItems) || !state.droppedItems.length) return false;
    const p = state.player;
    let idx = -1, bestD = 92;
    for (let i = 0; i < state.droppedItems.length; i++) {
      const b = state.droppedItems[i];
      if (!b || (b.zoneId && b.zoneId !== state.zoneId)) continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d <= bestD) { bestD = d; idx = i; }
    }
    if (idx < 0) return false;
    const bag = state.droppedItems.splice(idx, 1)[0];
    if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('collect-burst', bag.x, bag.y, { scale: 0.9, palette: 'gold' });
    let total = 0;
    Object.entries(bag.items || {}).forEach(([k, q]) => { if (q > 0) { addItem(k, q); total += q; } });
    toast(`🎒 Đã nhặt ${total} vật phẩm từ túi rơi!`, 'good');
    saveGame(true);
    return true;
  }

  // ===== v1.4.0: CRAFTING SPEED, BACKGROUND QUEUE & +1..+15 ENHANCE ENGINE =====
  const ENHANCE_RATES = [100, 100, 100, 100, 100, 100, 100, 100, 100, 75, 60, 45, 35, 25, 15];
  function getCraftSpeedFactor(stationId) {
    const cPts = (state.player.stats && state.player.stats.craft) || 0;
    const playerMult = 1 + cPts * 0.20;
    const stLv = (state.campLevels && state.campLevels[stationId || 'workbench']) || 1;
    const stationMult = 1 + Math.max(0, stLv - 1) * 0.18;
    return playerMult * stationMult * getWorldRates().craftSpeed;
  }
  function getStationInv(stationId) {
    if (!state.stationInv) state.stationInv = {};
    if (!state.stationInv[stationId]) state.stationInv[stationId] = {};
    return state.stationInv[stationId];
  }
  function getAvailMat(itemId, stationId) {
    const st = stationId ? getStationInv(stationId) : {};
    return (state.inv[itemId] || 0) + (st[itemId] || 0);
  }
  function consumeMat(itemId, qty, stationId) {
    let rem = qty;
    if (stationId) {
      const st = getStationInv(stationId);
      const takeSt = Math.min(rem, st[itemId] || 0);
      if (takeSt > 0) { st[itemId] -= takeSt; if (st[itemId] <= 0) delete st[itemId]; rem -= takeSt; }
    }
    if (rem > 0) { state.inv[itemId] = Math.max(0, (state.inv[itemId] || 0) - rem); if (state.inv[itemId] <= 0) delete state.inv[itemId]; }
  }
  function getEnhanceSuccessRate(curLv, forgeLv, pityStacks) {
    const base = curLv < ENHANCE_RATES.length ? ENHANCE_RATES[curLv] : 15;
    if (base >= 100) return 100;
    return Math.min(100, base + Math.max(0, forgeLv || 1) + (pityStacks || 0) * 5);
  }
  function getEnhanceDuration(curLv) {
    if (state.gmInstantCraft) return 0.1;
    const base = Math.min(10, 2 + Math.floor(curLv * 0.55));
    return Math.max(0.25, base / getCraftSpeedFactor('forge'));
  }
  function enqueueCraft(recipeIdx, qty, stationId) {
    const r = window.KNG.RECIPES[recipeIdx];
    if (!r) return false;
    const reqStation = (window.KNG.getRecipeStation) ? window.KNG.getRecipeStation(r) : (r.requiresSmelter ? 'smelter' : 'workbench');
    if (r.requiresSmelter || reqStation === 'smelter') {
      toast('🔥 Công thức này cần nung tại Lò Nung Nguyên Liệu (hoặc Lò Nung Dã Chiến)!', 'bad');
      return false;
    }
    const stId = stationId || 'workbench';
    const unlocked = (window.KNG.V250 && typeof window.KNG.V250.isRecipeUnlocked === 'function')
      ? window.KNG.V250.isRecipeUnlocked(r, state)
      : (!r.techNode || state.unlockedTech.includes(r.techNode));
    if (!unlocked) {
      const bReq = window.KNG.V250 && window.KNG.V250.getBossRecipeRequirement && window.KNG.V250.getBossRecipeRequirement(r);
      toast(bReq ? `🔒 Cần hạ ${bReq.bossName} [${bReq.diffLabel}] tại Tế Đàn!` : 'Chưa mở khóa công thức này trong Cây Học Thức!', 'bad');
      return false;
    }
    const maxCan = Math.min(...Object.entries(r.cost).map(([k, v]) => Math.floor(getAvailMat(k, stId) / Math.max(1, v))));
    const want = qty === 'max' ? maxCan : Math.max(1, Math.min(maxCan, Number(qty) || 1));
    if (want <= 0) { toast('Không đủ nguyên liệu!', 'bad'); return false; }
    Object.entries(r.cost).forEach(([k, v]) => consumeMat(k, v * want, stId));
    const baseT = window.KNG.getRecipeCraftTime ? window.KNG.getRecipeCraftTime(r) : 2.0;
    const unitTime = state.gmInstantCraft ? 0.1 : Math.max(0.2, baseT / getCraftSpeedFactor(stId));
    if (!Array.isArray(state.craftQueue)) state.craftQueue = [];
    state.craftQueue.push({
      id: 'cj_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      recipeIdx, stationId: stId, qty: want, done: 0, unitTime, prog: 0, costPerUnit: Object.assign({}, r.cost)
    });
    toast(`⚒ Đã thêm x${want} vào hàng đợi (${unitTime.toFixed(1)}s/món)!`, 'good');
    saveGame(true);
    return true;
  }
  function cancelCraftJob(jobId) {
    if (!Array.isArray(state.craftQueue)) return;
    const idx = state.craftQueue.findIndex(j => j.id === jobId);
    if (idx < 0) return;
    const job = state.craftQueue.splice(idx, 1)[0];
    const rem = Math.max(0, job.qty - job.done);
    if (rem > 0) Object.entries(job.costPerUnit || {}).forEach(([k, v]) => addItem(k, v * rem));
    toast(`↩ Đã hủy hàng đợi & hoàn 100% nguyên liệu (x${rem})!`, 'info');
    saveGame(true);
  }
  function grantCraftOutput(r) {
    if (!r) return;
    if (r.outPet) {
      const sp = window.KNG.CREATURE_MAP[r.outPet];
      if (sp) addTamedPet(sp, Math.max(1, state.player.lv - 2), null, 'Lắp ráp');
    } else if (r.out) {
      addItem(r.out, r.qty || 1);
    } else if (r.outWeapon) {
      const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
      const minRarIdx = forgeLv >= 8 ? 2 : forgeLv >= 4 ? 1 : 0;
      if (!state.ownedWeapons.includes(r.outWeapon)) state.ownedWeapons.push(r.outWeapon);
      const rar = rollRarity(minRarIdx); state.weaponRarities[r.outWeapon] = rar.id;
      if (window.KNG.ArkDurabilityV226) window.KNG.ArkDurabilityV226.setFullDurability('weapon', r.outWeapon, state);
      if (r.outWeapon === 'stone_axe' || r.outWeapon === 'stone_pick') advanceTutorial(0);
    } else if (r.outArmor) {
      const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
      const minRarIdx = forgeLv >= 8 ? 2 : forgeLv >= 4 ? 1 : 0;
      if (!state.ownedArmors.includes(r.outArmor)) state.ownedArmors.push(r.outArmor);
      const rar = rollRarity(minRarIdx); state.armorRarities[r.outArmor] = rar.id;
      if (window.KNG.ArkDurabilityV226) window.KNG.ArkDurabilityV226.setFullDurability('armor', r.outArmor, state);
    }
    progressQuest('craft', 1);
  }
  function startEnhanceJob(key, useCharm) {
    if (!key || key === 'w:fists') { toast('Không thể cường hóa Tay Không!', 'bad'); return false; }
    if (state.enhanceJob) { toast('Đang rèn cường hóa một món khác!', 'info'); return false; }
    const enh = getEnh(key);
    if (enh.lv >= 15) { toast('Đã đạt cấp tối đa +15!', 'info'); return false; }
    const cost = { iron_ingot: 1 + Math.floor(enh.lv / 2), crystal: enh.lv >= 4 ? Math.ceil((enh.lv - 3) / 2) : 0, alloy: enh.lv >= 7 ? Math.ceil((enh.lv - 6) / 2) : 0, energy_core: enh.lv >= 11 ? 1 : 0 };
    const ce = Object.entries(cost).filter(([, v]) => v > 0);
    if (!ce.every(([k, v]) => (state.inv[k] || 0) >= v)) { toast('Thiếu nguyên liệu cường hóa!', 'bad'); return false; }
    const charmUsed = !!(useCharm && enh.lv >= 9 && (state.inv.protect_charm || 0) > 0);
    ce.forEach(([k, v]) => consumeMat(k, v));
    if (charmUsed) consumeMat('protect_charm', 1);
    const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
    const rate = charmUsed ? 100 : getEnhanceSuccessRate(enh.lv, forgeLv, enh.pity || 0);
    const dur = getEnhanceDuration(enh.lv);
    state.enhanceJob = { key, targetLv: enh.lv + 1, rate, charmUsed, dur, prog: 0 };
    toast(`🔥 Đang rèn lên +${enh.lv + 1} (${dur.toFixed(1)}s • ${rate}%)...`, 'info');
    saveGame(true);
    return true;
  }
  // ===== v2.4.0: SMELTER ENGINE (BACKGROUND TIME + FUEL) =====
  function getSmelterSpeedFactor() {
    const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
    return (1 + Math.max(0, forgeLv - 1) * 0.15) * getWorldRates().smeltSpeed;
  }
  function loadSmelterFuel(itemId, qty) {
    if (isPinnedOnHotbar(itemId, 'item')) { toast(HOTBAR_PINNED_MSG, 'bad'); return false; }
    const fuels = window.KNG.SMELTER_FUELS || {};
    if (!fuels[itemId]) return false;
    const have = Math.floor(Number(state.inv[itemId]) || 0);
    if (have <= 0) { toast('Không đủ nhiên liệu này trong túi!', 'bad'); return false; }
    const addN = qty === 'all' ? have : Math.max(1, Math.min(have, Number(qty) || 1));
    state.inv[itemId] -= addN;
    if (state.inv[itemId] <= 0) delete state.inv[itemId];
    if (!state.smelterFuelInv) state.smelterFuelInv = {};
    state.smelterFuelInv[itemId] = (state.smelterFuelInv[itemId] || 0) + addN;
    if ((Number(state.smelterFuelSec) || 0) <= 0 && Array.isArray(state.smeltQueue) && state.smeltQueue.length > 0) {
      consumeNextSmelterFuelUnit();
    }
    toast(`🔥 Đã nạp +${addN} ${(window.KNG.ITEMS[itemId] && window.KNG.ITEMS[itemId].name) || itemId} vào Lò Nung!`, 'good');
    saveGame(true);
    return true;
  }
  function quickLoadSmelterFuel() {
    const pref = ['charcoal', 'wood', 'thatch', 'ancient_wood', 'oil', 'gasoline'];
    let skippedPinned = 0;
    for (let i = 0; i < pref.length; i++) {
      const k = pref[i];
      if ((state.inv[k] || 0) > 0) {
        if (isPinnedOnHotbar(k, 'item')) { skippedPinned++; continue; }
        return loadSmelterFuel(k, Math.min(5, state.inv[k]));
      }
    }
    if (skippedPinned > 0) {
      toast(`📌 Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ.`, 'info');
    } else {
      toast('Trong túi không có Gỗ, Than Củi, Rơm, Dầu hoặc Xăng để đốt lò!', 'bad');
    }
    return false;
  }
  function consumeNextSmelterFuelUnit() {
    const fuels = window.KNG.SMELTER_FUELS || {};
    const fInv = state.smelterFuelInv || {};
    const order = ['thatch', 'wood', 'ancient_wood', 'charcoal', 'oil', 'gasoline'];
    for (let i = 0; i < order.length; i++) {
      const k = order[i];
      if ((fInv[k] || 0) > 0 && fuels[k]) {
        fInv[k] -= 1;
        if (fInv[k] <= 0) delete fInv[k];
        const sec = fuels[k];
        state.smelterFuelSec = (Number(state.smelterFuelSec) || 0) + sec;
        state.smelterFuelMax = sec;
        state.smelterFuelType = k;
        return true;
      }
    }
    return false;
  }
  function enqueueSmelt(recipeId, qty) {
    const rec = (window.KNG.SMELTER_RECIPES || []).find(x => x.id === recipeId);
    if (!rec) return false;
    const costEntries = Object.entries(rec.in || {});
    const maxCan = Math.min(...costEntries.map(([k, v]) => Math.floor((state.inv[k] || 0) / Math.max(1, v))));
    const want = qty === 'max' ? maxCan : Math.max(1, Math.min(maxCan, Number(qty) || 1));
    if (want <= 0) { toast('Không đủ nguyên liệu để nung!', 'bad'); return false; }
    costEntries.forEach(([k, v]) => {
      state.inv[k] = Math.max(0, (state.inv[k] || 0) - v * want);
      if (state.inv[k] <= 0) delete state.inv[k];
    });
    const unitTime = state.gmInstantCraft ? 0.1 : Math.max(0.4, (rec.time || 4.0) / getSmelterSpeedFactor());
    if (!Array.isArray(state.smeltQueue)) state.smeltQueue = [];
    state.smeltQueue.push({
      id: 'sm_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      recipeId, qty: want, done: 0, unitTime, prog: 0, costPerUnit: Object.assign({}, rec.in)
    });
    const hasFuel = (Number(state.smelterFuelSec) || 0) > 0 || Object.values(state.smelterFuelInv || {}).some(v => v > 0);
    if (!hasFuel && !state.gmInstantCraft) {
      toast(`🔥 Đã xếp hàng nung x${want} ${rec.name} — hãy nạp nhiên liệu (Gỗ/Than/Dầu/Xăng) để bắt lửa!`, 'info');
    } else {
      toast(`🔥 Đã thêm x${want} ${rec.name} vào Lò Nung (${unitTime.toFixed(1)}s/mẻ)!`, 'good');
    }
    saveGame(true);
    return true;
  }
  function cancelSmeltJob(jobId) {
    if (!Array.isArray(state.smeltQueue)) return;
    const idx = state.smeltQueue.findIndex(j => j.id === jobId);
    if (idx < 0) return;
    const job = state.smeltQueue.splice(idx, 1)[0];
    const rem = Math.max(0, job.qty - job.done);
    if (rem > 0) Object.entries(job.costPerUnit || {}).forEach(([k, v]) => addItem(k, v * rem));
    toast(`↩ Đã hủy mẻ nung & hoàn 100% nguyên liệu (x${rem})!`, 'info');
    saveGame(true);
  }
  function collectSmelterOutput(itemId) {
    const out = state.smelterOutput || {};
    if (itemId === 'all') {
      let total = 0;
      Object.keys(out).forEach(k => {
        const q = Math.floor(Number(out[k]) || 0);
        if (q > 0) { addItem(k, q); total += q; }
        delete out[k];
      });
      if (total > 0) {
        toast(`🎒 Đã thu hoạch ${total} sản phẩm từ Lò Nung!`, 'good');
        if (window.KNG.Audio) window.KNG.Audio.play('levelup');
        saveGame(true); updateHUD();
      }
      return total;
    }
    const q = Math.floor(Number(out[itemId]) || 0);
    if (q <= 0) return 0;
    addItem(itemId, q);
    delete out[itemId];
    toast(`🎒 Đã thu hoạch x${q} ${(window.KNG.ITEMS[itemId] && window.KNG.ITEMS[itemId].name) || itemId}!`, 'good');
    saveGame(true); updateHUD();
    return q;
  }
  let _lastSmeltUiRefresh = 0;
  function tickSmelter(dt) {
    if (!Array.isArray(state.smeltQueue) || state.smeltQueue.length === 0) return;
    if (!state.smelterOutput) state.smelterOutput = {};
    const wasBurning = (Number(state.smelterFuelSec) || 0) > 0;
    if ((Number(state.smelterFuelSec) || 0) <= 0 && !state.gmInstantCraft) {
      state.smelterFuelType = null;
      consumeNextSmelterFuelUnit();
    }
    const burning = (Number(state.smelterFuelSec) || 0) > 0 || !!state.gmInstantCraft;
    let changed = (wasBurning !== burning);
    if (burning) {
      const isGasBurn = !state.gmInstantCraft && (Number(state.smelterFuelSec) || 0) > 0 && state.smelterFuelType === 'gasoline';
      const gasBoost = isGasBurn ? 1.25 : 1.0;
      if (!state.gmInstantCraft) {
        state.smelterFuelSec = Math.max(0, (Number(state.smelterFuelSec) || 0) - dt);
        if (state.smelterFuelSec <= 0) state.smelterFuelType = null;
      }
      const job = state.smeltQueue[0];
      const rec = (window.KNG.SMELTER_RECIPES || []).find(x => x.id === job.recipeId);
      if (rec) {
        job.prog += dt * gasBoost;
        while (job.prog >= job.unitTime && job.done < job.qty) {
          job.prog -= job.unitTime;
          job.done += 1;
          state.smelterOutput[rec.out] = (state.smelterOutput[rec.out] || 0) + (rec.outQty || 1);
          if (rec.exp && typeof grantExp === 'function') grantExp(rec.exp);
          if (!state.v220Stats) state.v220Stats = { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 };
          state.v220Stats.smeltedCount = (state.v220Stats.smeltedCount || 0) + 1;
          progressQuest('smelt', 1);
          progressQuest('craft', 1);
          changed = true;
        }
        if (job.done >= job.qty) {
          state.smeltQueue.shift();
          toast(`🔥 Lò Nung hoàn tất x${job.qty} ${rec.name}! Hãy vào thu hoạch.`, 'good');
          if (window.KNG.Audio) window.KNG.Audio.play('levelup');
          saveGame(true);
        }
      } else {
        state.smeltQueue.shift();
        changed = true;
      }
    }
    if (currentModal === 'smelter' && (changed || state.time - _lastSmeltUiRefresh >= 0.25)) {
      _lastSmeltUiRefresh = state.time;
      if (changed) {
        openModal('smelter');
      } else {
        const j0 = state.smeltQueue[0];
        const bar = document.getElementById('smelt-prog-fill');
        const txt = document.getElementById('smelt-prog-txt');
        if (bar && j0) bar.style.width = Math.min(100, Math.round((j0.prog / Math.max(0.1, j0.unitTime)) * 100)) + '%';
        if (txt && j0) txt.textContent = `${j0.done}/${j0.qty} (${Math.max(0, j0.unitTime - j0.prog).toFixed(1)}s)`;
        const fBar = document.getElementById('smelt-fuel-fill');
        const fTxt = document.getElementById('smelt-fuel-txt');
        const fSec = Number(state.smelterFuelSec) || 0;
        const fMax = Math.max(1, Number(state.smelterFuelMax) || 1);
        if (fBar) fBar.style.width = Math.min(100, Math.round((fSec / fMax) * 100)) + '%';
        if (fTxt) {
          const gasNote = state.smelterFuelType === 'gasoline' ? ' Xăng (⚡+25%)' : '';
          fTxt.textContent = fSec > 0 ? `🔥 Đang cháy${gasNote}: ${fSec.toFixed(1)}s` : '💨 Tắt lửa (cần nhiên liệu)';
        }
      }
    }
  }

  let _lastCraftUiRefresh = 0;
  function tickCraftAndEnhance(dt) {
    tickSmelter(dt);
    let changed = false;
    if (Array.isArray(state.craftQueue) && state.craftQueue.length > 0) {
      const job = state.craftQueue[0];
      job.prog += dt;
      if (job.prog >= job.unitTime) {
        job.prog -= job.unitTime;
        job.done += 1;
        grantCraftOutput(window.KNG.RECIPES[job.recipeIdx]);
        changed = true;
        if (job.done >= job.qty) {
          state.craftQueue.shift();
          toast(`✅ Hoàn thành chế tạo x${job.qty}!`, 'good');
          if (window.KNG.Audio) window.KNG.Audio.play('levelup');
          saveGame(true);
        }
      }
      if (state.time - _lastCraftUiRefresh >= 0.25 && (currentModal === 'craft' || currentModal === 'craft_workbench' || currentModal === 'craft_alchemy' || currentModal === 'campfire' || currentModal === 'mecha_foundry')) {
        _lastCraftUiRefresh = state.time;
        const bar = document.getElementById('cj-prog-fill');
        const txt = document.getElementById('cj-prog-txt');
        if (bar && state.craftQueue[0]) {
          const j0 = state.craftQueue[0];
          bar.style.width = Math.min(100, Math.round((j0.prog / Math.max(0.1, j0.unitTime)) * 100)) + '%';
          if (txt) txt.textContent = `${j0.done}/${j0.qty} (${Math.max(0, j0.unitTime - j0.prog).toFixed(1)}s)`;
        } else if (changed) {
          openModal(currentModal);
        }
      }
    }
    if (state.enhanceJob) {
      const ej = state.enhanceJob;
      ej.prog += dt;
      if (ej.prog >= ej.dur) {
        state.enhanceJob = null;
        const enh = getEnh(ej.key);
        if (Math.random() * 100 < ej.rate) {
          enh.lv += 1; enh.pity = 0; recalcStats();
          toast(`✨ CƯỜNG HÓA THÀNH CÔNG: +${enh.lv}!`, 'good');
          if (window.KNG.Audio) window.KNG.Audio.play('levelup');
        } else {
          enh.pity = (enh.pity || 0) + 1;
          toast(`💨 Rèn thất bại (${ej.rate}%) — Không vỡ đồ! Tích lũy Pity +${enh.pity * 5}%`, 'info');
        }
        saveGame(true);
        if (currentModal === 'enhance') openModal('enhance');
      } else if (state.time - _lastCraftUiRefresh >= 0.2 && currentModal === 'enhance') {
        _lastCraftUiRefresh = state.time;
        const ebar = document.getElementById('ej-prog-fill');
        const etxt = document.getElementById('ej-prog-txt');
        if (ebar) ebar.style.width = Math.min(100, Math.round((ej.prog / Math.max(0.1, ej.dur)) * 100)) + '%';
        if (etxt) etxt.textContent = `Còn ${Math.max(0, ej.dur - ej.prog).toFixed(1)}s`;
      }
    }
  }

  function useConsumableById(id) {
    const it = window.KNG.ITEMS[id];
    if (!it || (state.inv[id] || 0) <= 0) return false;
    if (it.type === 'food') {
      state.inv[id] -= 1;
      if (state.inv[id] <= 0) delete state.inv[id];
      const hMult = state.player.statusEffects && state.player.statusEffects.poison ? 0.7 : 1.0;
      const healAmt = Math.round((it.heal || 0) * hMult);
      const dur = id === 'heal_potion' ? 6.0 : 4.5;
      if (!Array.isArray(state.player.hotList)) state.player.hotList = [];
      if (healAmt > 0) state.player.hotList.push({ rem: healAmt, rate: healAmt / dur });
      state.player.food = Math.min(state.player.maxFood, state.player.food + (it.foodRestore || 15));
      state.player.eatT = 0.55;
      if (window.KNG.PixelFxVFX && healAmt >= 15) window.KNG.PixelFxVFX.spawn('heal', state.player.x, state.player.y - 8, { scale: 0.85, palette: 'heal' });
      spawnParticles(state.player.x, state.player.y - 16, 'dot', 6, '#e0a96d');
      floater(state.player.x, state.player.y - 36, `+${healAmt} HP/${dur}s`, '#7cf09e');
      return true;
    }
    if (id === 'spyglass') { useSpyglass(); return true; }
    if (id === 'grappling_hook') { useGrapplingHook(); return true; }
    if (id === 'smoke_bomb') { useSmokeBomb(); return true; }
    if (id === 'cryopod') {
      const p = state.player;
      const nearPets = (state.pets || [])
        .filter(pt => pt && pt.zoneId === state.zoneId && pt.hp > 0 && Math.hypot((pt.x || 0) - p.x, (pt.y || 0) - p.y) <= 220)
        .sort((a, b) => {
          const aAct = (state.activePet && a.uid === state.activePet.uid) ? -1 : 0;
          const bAct = (state.activePet && b.uid === state.activePet.uid) ? -1 : 0;
          if (aAct !== bAct) return aAct - bAct;
          return Math.hypot((a.x || 0) - p.x, (a.y || 0) - p.y) - Math.hypot((b.x || 0) - p.x, (b.y || 0) - p.y);
        });
      if (nearPets.length > 0) {
        const pt = nearPets[0];
        state.inv.cryopod -= 1;
        if (state.inv.cryopod <= 0) delete state.inv.cryopod;
        if (state.mounted && state.activePet && state.activePet.uid === pt.uid) {
          state.mounted = false; state.flying = false;
        }
        pt.zoneId = null;
        pt.statusEffects = {};
        pt.cryoStoredWithPod = true;
        pt.hp = Math.min(pt.maxHp || 100, Math.round((pt.hp || 1) + (pt.maxHp || 100) * 0.15));
        if (state.activePet && state.activePet.uid === pt.uid) state.activePet = null;
        state.fx.push({ kind: 'whistle_wave', x: pt.x || p.x, y: pt.y || p.y, r: 90, color: '#38bdf8', life: 0.45, maxLife: 0.45 });
        spawnParticles(pt.x || p.x, (pt.y || p.y) - 10, 'dot', 10, '#7dd3fc');
        if (window.KNG.Audio) window.KNG.Audio.play('ui');
        toast(`❄️ Đã thu ${pt.name} vào Viên Nang Đông Lạnh (+15% HP, đóng băng đói & trưởng thành)!`, 'good');
        saveGame(true); updateHUD();
        return true;
      }
      const frozenPets = (state.pets || []).filter(pt => pt && pt.zoneId === null && pt.hp > 0);
      if (frozenPets.length > 0) {
        openModal('cryopod_deploy');
        return true;
      }
      toast('❄️ Đứng gần thú nuôi (≤220px) để thu vào Viên Nang Đông Lạnh, hoặc thu thú trước rồi dùng để thả tại chỗ!', 'info');
      return false;
    }
    if (id === 'capsule') {
      const p = state.player;
      let targetEnt = null, bestD = 240;
      (state.entities || []).forEach(e => {
        if (!e || e.dead || e.isBoss || e.isDummy) return;
        if (!e.sleeping && !e.hackable && !e.submitting) return;
        const d = Math.hypot((e.x || 0) - p.x, (e.y || 0) - p.y);
        if (d <= bestD) { bestD = d; targetEnt = e; }
      });
      if (!targetEnt) {
        toast('🔮 Hãy làm xỉu (EMP / khuất phục) 1 sinh vật hoang dã rồi đứng gần để dùng Viên Nang Thu Thú!', 'info');
        return false;
      }
      if (window.KNG.Taming && window.KNG.Taming.canTame) {
        const chk = window.KNG.Taming.canTame(p.lv, targetEnt.spec);
        if (!chk.ok) { toast(chk.reason, 'bad'); return false; }
      }
      state.inv.capsule -= 1;
      if (state.inv.capsule <= 0) delete state.inv.capsule;
      state.fx.push({ line: true, x: p.x, y: p.y - 14, tx: targetEnt.x, ty: targetEnt.y - 12, color: '#c084fc', lineW: 5, life: 0.35, maxLife: 0.35 });
      state.fx.push({ kind: 'whistle_wave', x: targetEnt.x, y: targetEnt.y, r: 90, color: '#38bdf8', life: 0.45, maxLife: 0.45 });
      spawnParticles(targetEnt.x, targetEnt.y - 10, 'dot', 12, '#c084fc');
      if (window.KNG.Audio) window.KNG.Audio.play('ui');
      const capGain = targetEnt.submitting ? 50 : 45;
      targetEnt.tameProg = Math.min(100, (Number(targetEnt.tameProg) || 0) + capGain);
      targetEnt.tameEff = Math.min(100, (Number(targetEnt.tameEff) || 85) + 15);
      if (targetEnt.submitting) targetEnt.submitTimer = Math.max(Number(targetEnt.submitTimer) || 0, 10);
      if (targetEnt.tameProg >= 100) {
        targetEnt.dead = true;
        targetEnt.sleeping = false;
        targetEnt.hackable = false;
        targetEnt.submitting = false;
        const effPct = Math.round(targetEnt.tameEff || 100);
        const bonusLv = Math.round(targetEnt.lv * 0.5 * (effPct / 100));
        addTamedPet(targetEnt.spec, targetEnt.lv + Math.min(60, bonusLv), targetEnt.element, `Viên Nang Thu Thú 🔮 (${effPct}% HQ)`, effPct / 100, false, { gender: targetEnt.gender });
        if (currentModal === 'dino_inv' || currentModal === 'bag') closeModal();
      } else {
        floater(targetEnt.x, targetEnt.y - 44, `🔮 +${capGain}% Thuần (${Math.round(targetEnt.tameProg)}%)`, '#c084fc');
        toast(`🔮 Viên Nang Thu Thú: ${targetEnt.name} đạt ${Math.round(targetEnt.tameProg)}% (+15% hiệu suất)!`, 'good');
      }
      saveGame(true); updateHUD();
      return true;
    }
    if (it.type === 'snare') {
      equipSnare(id);
      return true;
    }
    if (id === 'protect_charm') {
      toast('🛡️ Bùa Bảo Hộ được tự động kích hoạt tại Đài Cường Hóa (để giữ cấp khi đập đồ +6 trở lên)!', 'info');
      return false;
    }
    if (id === 'narcotic') {
      const p = state.player;
      let targetEnt = null, bestD = 220;
      (state.entities || []).forEach(e => {
        if (!e || e.dead || e.isBoss || e.isDummy || !e.sleeping) return;
        const d = Math.hypot((e.x || 0) - p.x, (e.y || 0) - p.y);
        if (d <= bestD) { bestD = d; targetEnt = e; }
      });
      if (!targetEnt) {
        toast('💉 Hãy đứng gần sinh vật hoang dã đang ngủ (≤220px) để bơm Thuốc Gây Mê (+80 + 14% Max Torpor & giữ 4s)!', 'info');
        return false;
      }
      state.inv.narcotic -= 1;
      if (state.inv.narcotic <= 0) delete state.inv.narcotic;
      const maxT = Math.max(100, Number(targetEnt.maxTorpor) || 100);
      let added = 0, wakeFmt = '';
      if (_arkWS && _arkWS.feedNarcoticToSleeping) {
        const res = _arkWS.feedNarcoticToSleeping(targetEnt, 'narcotic');
        added = res.added || Math.round(80 + maxT * 0.14);
        wakeFmt = _arkWS.formatTorporTime ? _arkWS.formatTorporTime(res.wakeupSec) : `${res.wakeupSec}s`;
      } else {
        const fill = Math.round(80 + maxT * 0.14);
        const before = Number(targetEnt.torpor) || 0;
        targetEnt.torpor = Math.min(maxT, before + fill);
        targetEnt.narcoticHoldSec = Math.max(Number(targetEnt.narcoticHoldSec) || 0, 4.0);
        added = Math.round(targetEnt.torpor - before);
      }
      floater(targetEnt.x, targetEnt.y - 44, `💤 +${added} Mê (Giữ 4s)`, '#c084fc');
      spawnParticles(targetEnt.x, targetEnt.y - 10, 'dot', 8, '#c084fc');
      toast(`💉 Đã bơm +${added} Torpor cho ${targetEnt.name} (${Math.round(targetEnt.torpor)}/${maxT}${wakeFmt ? ' • Tỉnh sau ' + wakeFmt : ''})!`, 'good');
      saveGame(true); updateHUD();
      return true;
    }
    if (id === 'hacker_tool') {
      const p = state.player;
      let targetEnt = null, bestD = 220;
      (state.entities || []).forEach(e => {
        if (!e || e.dead || e.isBoss || e.isDummy || !e.hackable || !e.mecha) return;
        const d = Math.hypot((e.x || 0) - p.x, (e.y || 0) - p.y);
        if (d <= bestD) { bestD = d; targetEnt = e; }
      });
      if (!targetEnt) {
        toast('📟 Hãy dùng đạn EMP làm tê liệt thú cơ khí rồi đứng gần (≤220px) để giải mã thu phục!', 'info');
        return false;
      }
      if (window.KNG.Taming && window.KNG.Taming.canTame) {
        const chk = window.KNG.Taming.canTame(p.lv, targetEnt.spec);
        if (!chk.ok) { toast(chk.reason, 'bad'); return false; }
      }
      state.inv.hacker_tool -= 1;
      if (state.inv.hacker_tool <= 0) delete state.inv.hacker_tool;
      state.fx.push({ line: true, x: p.x, y: p.y - 14, tx: targetEnt.x, ty: targetEnt.y - 12, color: '#2ae8ff', lineW: 5, life: 0.35, maxLife: 0.35 });
      spawnParticles(targetEnt.x, targetEnt.y - 10, 'dot', 12, '#2ae8ff');
      if (window.KNG.Audio) window.KNG.Audio.play('ui');
      targetEnt.dead = true;
      targetEnt.hackable = false;
      addTamedPet(targetEnt.spec, targetEnt.lv, targetEnt.element, 'Giải mã EMP', 1.0, false, { gender: targetEnt.gender });
      if (currentModal === 'bag') closeModal();
      saveGame(true); updateHUD();
      return true;
    }
    if (id === 'flippers') {
      toast('🏊 Chân Vịt tự động kích hoạt bị động khi có trong Balo (+100% tốc độ bơi dưới nước)!', 'info');
      return false;
    }
    if (it.type === 'util') {
      state.inv[id] -= 1;
      if (state.inv[id] <= 0) delete state.inv[id];
      if (id === 'mindwipe_tonic') {
        let refunded = 0; Object.keys(state.player.stats).forEach(k => { refunded += state.player.stats[k] || 0; state.player.stats[k] = 0; });
        state.player.statPts += refunded; recalcStats();
        if (state.activePet) { let pr = 0; Object.keys(state.activePet.stats || {}).forEach(k => { pr += state.activePet.stats[k] || 0; state.activePet.stats[k] = 0; }); state.activePet.statPts += pr; }
        toast(`🔄 Đã tẩy điểm! Hoàn trả ${refunded} Điểm Tiềm Năng.`, 'good');
      } else if (id === 'tame_booster') { state.tameBoostTimer = 60; toast('💚 x2 Tốc độ thuần hóa trong 60s!', 'good'); }
      else if (id === 'pet_exp_potion') { if (state.activePet) { window.KNG.Taming.grantPetExp(state.activePet, 800, toast); toast('✨ +800 EXP cho thú đang gọi!', 'good'); } else { addItem(id, 1); toast('Chưa có thú đang gọi!', 'bad'); } }
      else if (id === 'awakening_elixir') {
        if (state.activePet && !state.activePet.awakened) {
          state.activePet.awakened = true;
          const _bmAw = window.KNG.ArkBabyMaturation;
          if (_bmAw && typeof _bmAw.syncPetStatsForMaturation === 'function') {
            _bmAw.syncPetStatsForMaturation(state.activePet, window.KNG.CREATURE_MAP[state.activePet.creatureId], state);
            state.activePet.hp = state.activePet.maxHp;
          } else {
            state.activePet.maxHp = Math.round(state.activePet.maxHp * 1.2);
            state.activePet.hp = state.activePet.maxHp;
            state.activePet.atk = Math.round(state.activePet.atk * 1.2);
          }
          toast('⚗️ Thức tỉnh nguyên tố thú +20% HP/ATK vĩnh viễn!', 'good');
        } else {
          addItem(id, 1);
          toast('Thú đã thức tỉnh hoặc chưa gọi thú!', 'bad');
        }
      }
      else if (id === 'flare') {
        state.flareTimer = 30;
        state.fx.push({ x: state.player.x, y: state.player.y, r: 240, color: '#ffdf4d', lineW: 5, life: 1.5, maxLife: 1.5 });
        spawnParticles(state.player.x, state.player.y - 18, 'dot', 14, '#ffe066');
        (state.entities || []).forEach(e => {
          if (!e || e.dead || e.isBoss || e.isElite || e.isDummy || e.sleeping || e.hackable) return;
          const sp = e.spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[e.creatureId]);
          const sz = (sp && sp.sizeTier) || 2;
          const diet = (sp && sp.diet) || '';
          const isSmallCarnivore = sz <= 1 && (diet === 'carnivore' || diet === 'omnivore' || e.hostile || (sp && sp.hostile));
          if (!isSmallCarnivore) return;
          if (Math.hypot((e.x || 0) - state.player.x, (e.y || 0) - state.player.y) <= 240) {
            e.fleeTimer = Math.max(e.fleeTimer || 0, 6);
            e.provoked = 0;
            e.aiTarget = null;
            floater(e.x, e.y - 42, '🎆 Hoảng sợ!', '#ffe066');
          }
        });
        toast('🎆 Pháo Sáng chiếu sáng xuyên đêm/hang & xua thú nhỏ trong 30s!', 'good');
      }
      else if (id === 'stun_grenade') { state.entities.forEach(e => { if (!e.dead && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 190) e.trapped = 4; }); state.fx.push({ x: state.player.x, y: state.player.y, r: 190, color: '#fff', lineW: 4, life: 0.4, maxLife: 0.4 }); toast('💣 Đã làm choáng quái xung quanh 4s!', 'good'); }
      return true;
    }
    return false;
  }
  window.KNG.useConsumableById = (id) => {
    const ok = useConsumableById(id);
    if (ok) { saveGame(true); updateHUD(); }
    return ok;
  };

  function clearEquippedSnare() {
    if (!state) return;
    if (state.equippedSnare || state.snareCharging || state.snareCharge) {
      state.equippedSnare = null;
      state.snareCharging = false;
      state.snareCharge = 0;
    }
  }

  function equipSnare(id) {
    const it = window.KNG.ITEMS && window.KNG.ITEMS[id];
    if (!it || it.type !== 'snare') return false;
    if ((state.inv[id] || 0) <= 0) {
      clearEquippedSnare();
      toast(`Hết ${it.name} trong túi!`, 'bad');
      return false;
    }
    if (state.equippedSnare === id) {
      clearEquippedSnare();
      if (hotbarCtrl) hotbarCtrl.showItemToast(`Đã cất ${it.name}`);
      updateHUD();
      return true;
    }
    state.equippedSnare = id;
    state.snareCharging = false;
    state.snareCharge = 0;
    state.ghostPlaceId = null;
    if (currentModal === 'bag') closeModal();
    const label = `${it.icon} Đang cầm ${it.name} — giữ NÉM để tụ lực xa!`;
    if (hotbarCtrl) hotbarCtrl.showItemToast(label);
    else toast(label, 'info');
    updateHUD();
    return true;
  }

  function releaseSnareThrow(forceQuick) {
    const id = state.equippedSnare;
    if (!id) { state.snareCharging = false; state.snareCharge = 0; return false; }
    const it = window.KNG.ITEMS && window.KNG.ITEMS[id];
    const charge = forceQuick ? 0 : Math.max(0, Math.min(1, Number(state.snareCharge) || 0));
    state.snareCharging = false;
    state.snareCharge = 0;
    if (!it || (state.inv[id] || 0) <= 0) {
      clearEquippedSnare();
      updateHUD();
      return false;
    }
    state.inv[id] -= 1;
    if (state.inv[id] <= 0) delete state.inv[id];
    const ang = state.player.aimAngle || 0;
    const range = 260 + charge * 300;
    const spd = 460 + charge * 280;
    const life = range / spd;
    state.projectiles.push({
      x: state.player.x, y: state.player.y - 10,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      life, maxLife: life, dmg: 0, radius: id === 'bola' ? 14 : 20,
      snareId: id, snareTier: it.snareTier || 1, snareDur: it.snareDur || 12,
      color: id === 'net_large' ? '#7ef2ff' : '#d9b57e'
    });
    state.player.swingT = 0.8;
    if (window.KNG.Audio) window.KNG.Audio.play('bow');
    if (charge >= 0.95) toast(`${it.icon} Ném tối đa (${Math.round(range)}px)!`, 'good');
    if ((state.inv[id] || 0) <= 0) {
      clearEquippedSnare();
      if (Array.isArray(state.hotbar)) {
        for (let i = 0; i < state.hotbar.length; i++) {
          if (state.hotbar[i] && state.hotbar[i].kind === 'item' && state.hotbar[i].id === id) state.hotbar[i] = null;
        }
      }
      toast(`Đã dùng hết ${it.name}!`, 'info');
    }
    saveGame(true);
    updateHUD();
    return true;
  }

  function startAttackInput() {
    if (state.whistleAim || isWhistleRadialOpen() || performance.now() < (state._suppressAttackUntil || 0)) return;
    if (state.equippedSnare && !state.mounted) {
      attackHold = true;
      state.snareCharging = true;
      state.snareCharge = 0;
      return;
    }
    attackHold = true;
    performAttack();
  }

  function endAttackInput(cancelled) {
    attackHold = false;
    if (state.snareCharging) {
      if (cancelled) {
        state.snareCharging = false;
        state.snareCharge = 0;
      } else {
        releaseSnareThrow(false);
      }
    }
  }

  const HOTBAR_PINNED_MSG = '📌 Vật phẩm đang gắn trên Thanh Công Cụ — hãy tháo khỏi Thanh Công Cụ trước khi chuyển!';
  function isPinnedOnHotbar(id, kind) {
    if (!id || !state || !Array.isArray(state.hotbar)) return false;
    return state.hotbar.some(s => s && s.id === id && (!kind || s.kind === kind || (kind === 'item' && s.kind === 'place')));
  }
  function unpinFromHotbar(id, kind) {
    if (!id || !state || !Array.isArray(state.hotbar)) return false;
    let removed = false;
    for (let i = 0; i < state.hotbar.length; i++) {
      const s = state.hotbar[i];
      if (s && s.id === id && (!kind || s.kind === kind || (kind === 'item' && s.kind === 'place'))) {
        state.hotbar[i] = null;
        removed = true;
      }
    }
    if (removed) {
      saveGame(true);
      updateHUD();
    }
    return removed;
  }
  window.KNG.isPinnedOnHotbar = isPinnedOnHotbar;
  window.KNG.unpinFromHotbar = unpinFromHotbar;

  function assignTokenToHotbar(token, targetIdx) {
    if (!_v151 || !token) return false;
    const entry = _v151.makeEntryFromBagToken(token, state);
    if (!entry) { toast('Vật phẩm không hợp lệ hoặc số lượng 0!', 'bad'); return false; }
    if (!Array.isArray(state.hotbar) || state.hotbar.length !== 10) state.hotbar = new Array(10).fill(null);
    let idx = (typeof targetIdx === 'number' && targetIdx >= 0 && targetIdx < 10) ? targetIdx : -1;
    if (idx < 0) {
      const existing = state.hotbar.findIndex(s => s && s.kind === entry.kind && s.id === entry.id);
      if (existing >= 0) { if (hotbarCtrl) hotbarCtrl.showItemToast(`Đã ở ô ${existing === 9 ? 0 : existing + 1}`); return true; }
      idx = state.hotbar.findIndex(s => s === null);
      if (idx < 0) { toast('Hotbar đã đầy 10 ô! Nhấn giữ 1 ô để tháo.', 'bad'); return false; }
    }
    // Remove duplicate from other slot
    for (let i = 0; i < 10; i++) {
      if (i !== idx && state.hotbar[i] && state.hotbar[i].kind === entry.kind && state.hotbar[i].id === entry.id) {
        state.hotbar[i] = null;
      }
    }
    state.hotbar[idx] = entry;
    saveGame(true);
    updateHUD();
    if (hotbarCtrl) hotbarCtrl.showItemToast(`Đã gắn vào ô ${idx === 9 ? 0 : idx + 1}`);
    return true;
  }

  function equipArmorToSlot(armorId, preferredSlot) {
    const a = (window.KNG.ARMORS || []).find(x => x.id === armorId);
    if (!a || !state.ownedArmors.includes(armorId)) return false;
    if (!state.player.equipSlots) state.player.equipSlots = { head: null, chest: state.player.armorId || null, hands: null, legs: null, feet: null, offhand: null, seal: null };
    if (!('legs' in state.player.equipSlots)) state.player.equipSlots.legs = null;
    let slotKey;
    if (a.isPiece && a.slot) {
      if (preferredSlot && preferredSlot !== a.slot && ['head', 'chest', 'hands', 'legs', 'feet'].includes(preferredSlot)) {
        const slNames = { head: 'Nón', chest: 'Áo', legs: 'Quần', hands: 'Găng Tay', feet: 'Giày' };
        toast(`Mảnh này thuộc ô ${slNames[a.slot] || a.slot} — đã tự gắn đúng ô!`, 'info');
      }
      slotKey = a.slot;
    } else {
      slotKey = (preferredSlot && ['head', 'chest', 'hands', 'legs', 'feet', 'offhand'].includes(preferredSlot))
        ? preferredSlot
        : (_v151 ? _v151.inferEquipSlot(a) : 'chest');
    }
    state.player.equipSlots[slotKey] = armorId;
    state.player.armorId = state.player.equipSlots.chest || null;
    if (window.KNG.HeroEngine && typeof window.KNG.HeroEngine.clearCache === 'function') window.KNG.HeroEngine.clearCache();
    recalcStats(); saveGame(true); updateHUD();
    return true;
  }

  function unequipSlot(slotKey) {
    if (!state.player.equipSlots) return false;
    if (!state.player.equipSlots[slotKey]) return false;
    state.player.equipSlots[slotKey] = null;
    if (slotKey === 'chest') state.player.armorId = null;
    if (window.KNG.HeroEngine && typeof window.KNG.HeroEngine.clearCache === 'function') window.KNG.HeroEngine.clearCache();
    recalcStats(); saveGame(true); updateHUD();
    return true;
  }

  function drawArkPreviewCanvas(petTabMode, petObj) {
    const cv = document.getElementById('ark-preview-canvas');
    if (!cv) return;
    if (petTabMode === 'pet' && petObj && window.KNG.Render && window.KNG.Render.drawPetPortrait) {
      window.KNG.Render.drawPetPortrait(cv, petObj);
    } else if (window.KNG.Render && window.KNG.Render.drawHeroAvatar) {
      const hero = (window.KNG.HEROES || []).find(h => h.id === state.player.heroId) || window.KNG.HEROES[0];
      window.KNG.Render.drawHeroAvatar(cv, hero);
    }
  }

  function bindArkV151Common(body, refreshFn, opts) {
    const o = opts || {};
    const getTargetInvFn = o.getTargetInvFn || null;
    const targetMaxW = o.targetMaxW || null;
    const targetCreatureId = o.targetCreatureId || null;
    const stationId = o.stationId || 'workbench';

    // Preserve scroll positions inside modal when selecting recipes or items
    const refreshPreservingScroll = () => {
      const sels = ['.ark-craft-grid', '.ark-item-grid', '.ark-left', '#modal-content'];
      const saved = sels.map(s => {
        const el = (s === '#modal-content') ? document.getElementById('modal-content') : body.querySelector(s);
        return el ? el.scrollTop : -1;
      });
      refreshFn();
      const mc = document.getElementById('modal-content');
      if (!mc) return;
      sels.forEach((s, idx) => {
        if (saved[idx] < 0) return;
        const el = (s === '#modal-content') ? mc : mc.querySelector(s);
        if (el) el.scrollTop = saved[idx];
      });
    };

    // Left Pane Tabs [🎒 TÚI ĐỒ | ⚒ CHẾ TẠO]
    body.querySelectorAll('[data-left-tab]').forEach(b => {
      b.onclick = () => { arkLeftTab = b.dataset.leftTab; refreshFn(); };
    });

    // Category filter pills (v2.2.11)
    body.querySelectorAll('[data-ark-filter]').forEach(b => {
      b.onclick = () => { arkFilter = b.dataset.arkFilter || 'all'; refreshPreservingScroll(); };
    });

    // Search
    const srch = body.querySelector('#ark-search');
    if (srch) srch.oninput = () => {
      arkSearch = srch.value; refreshFn();
      const ns = document.getElementById('ark-search');
      if (ns) { ns.focus(); ns.setSelectionRange(ns.value.length, ns.value.length); }
    };

    // Compact toolbar icon buttons
    const fBtn = body.querySelector('#ark-filter-cycle');
    if (fBtn) fBtn.onclick = () => {
      const ord = ['all', 'eq', 'mat', 'food', 'ammo', 'saddle'];
      arkFilter = ord[(ord.indexOf(arkFilter) + 1) % ord.length];
      refreshFn();
    };
    body.querySelectorAll('[data-ark-sort]').forEach(b => b.onclick = () => {
      const ord = ['cat', 'weight', 'az'];
      arkSortMode = ord[(ord.indexOf(arkSortMode) + 1) % ord.length];
      if (_u143 && _u143.sortInventoryKeys) {
        if (b.dataset.arkSort === 'player') state.inv = _u143.sortInventoryKeys(state.inv, arkSortMode);
        else if (getTargetInvFn) {
          const tInv = getTargetInvFn();
          const sorted = _u143.sortInventoryKeys(tInv, arkSortMode, targetCreatureId);
          Object.keys(tInv).forEach(k => delete tInv[k]);
          Object.assign(tInv, sorted);
        }
      }
      saveGame(true); refreshFn();
    });
    const splitTogBtn = body.querySelector('#ark-split-toggle');
    if (splitTogBtn) splitTogBtn.onclick = () => {
      window.KNG.splitHalfMode = !window.KNG.splitHalfMode;
      toast(window.KNG.splitHalfMode ? '✂ Bật chế độ Tách đôi khi kéo thả stack!' : 'Đã tắt Tách đôi (kéo thả cả stack).', 'info');
      refreshFn();
    };
    const qxBtn = body.querySelector('#ark-quick-xfer');
    if (qxBtn) qxBtn.onclick = () => {
      if (getTargetInvFn && arkSelectedToken && arkSelectedToken.startsWith('i:')) {
        const id = arkSelectedToken.slice(2);
        const tInv = getTargetInvFn();
        const res = window.KNG.Taming.transferItem(state.inv, tInv, id, 'all', targetMaxW, targetCreatureId);
        if (res.full) toast('Kho đích không đủ tải trọng!', 'bad');
        saveGame(true); refreshFn();
      } else if (arkSelectedToken) {
        assignTokenToHotbar(arkSelectedToken, -1);
      }
    };
    const dropBtn = body.querySelector('#ark-drop-btn');
    if (dropBtn) dropBtn.onclick = () => {
      if (!arkSelectedToken || !arkSelectedToken.startsWith('i:')) return;
      const id = arkSelectedToken.slice(2);
      if ((state.inv[id] || 0) <= 0) return;
      dropItemToGround(state.inv, id, 1);
      if ((state.inv[id] || 0) <= 0) arkSelectedToken = null;
      refreshFn();
    };

    const bindSelDetailActs = (rootEl) => {
      if (!rootEl) return;
      rootEl.querySelectorAll('[data-eat-sel]').forEach(b => b.onclick = () => { useConsumableById(b.dataset.eatSel); saveGame(true); updateHUD(); refreshFn(); });
      rootEl.querySelectorAll('[data-util-sel]').forEach(b => b.onclick = () => { useConsumableById(b.dataset.utilSel); saveGame(true); updateHUD(); refreshFn(); });
      rootEl.querySelectorAll('[data-equip-armor]').forEach(b => b.onclick = () => { equipArmorToSlot(b.dataset.equipArmor); refreshFn(); });
      rootEl.querySelectorAll('[data-assign-hb]').forEach(b => b.onclick = () => { assignTokenToHotbar(b.dataset.assignHb, -1); });
    };

    const bindRecipeDetailActs = (rootEl) => {
      if (!rootEl) return;
      rootEl.querySelectorAll('[data-cr-go]').forEach(b => {
        b.onclick = () => {
          const [idxStr, qtyStr] = b.dataset.crGo.split(':');
          const q = qtyStr === 'max' ? 'max' : Number(qtyStr);
          enqueueCraft(Number(idxStr), q, stationId);
          refreshPreservingScroll();
        };
      });
      rootEl.querySelectorAll('[data-assign-hb]').forEach(b => b.onclick = () => { assignTokenToHotbar(b.dataset.assignHb, -1); });
      rootEl.querySelectorAll('[data-goto-smelter]').forEach(b => b.onclick = () => {
        const p = state.player || { x: 0, y: 0 };
        const nearField = (state.builds[state.zoneId] || []).find(bd => bd.type === 'field_smelter' && Math.hypot(bd.x - p.x, bd.y - p.y) <= 180);
        if (nearField) { openModal('smelter', { fieldBuild: nearField }); return; }
        const campZone = window.KNG.ZONES && window.KNG.ZONES.camp;
        const smSt = campZone && (campZone.structures || []).find(s => s.type === 'smelter');
        if (state.zoneId === 'camp' && smSt && Math.hypot(smSt.x - p.x, smSt.y - p.y) <= 220) {
          openModal('smelter'); return;
        }
        toast('🔥 Hãy đến Lò Nung Nguyên Liệu ở góc Đông Nam Doanh Trại (2060, 1740) hoặc đặt Lò Nung Dã Chiến!', 'info');
      });
    };

    // Inventory cell selection & double-tap equip (NO full modal rebuild on single tap!)
    body.querySelectorAll('[data-pcell]').forEach(el => {
      const token = el.dataset.pcell;
      let lastTap = 0;
      el.onclick = () => {
        if (performance.now() < (window.KNG._justDraggedUntil || 0)) return;
        const now = performance.now();
        const isDouble = (now - lastTap) < 320;
        lastTap = now;
        arkSelectedToken = token;
        arkSelectedSrc = 'player';
        if (token.startsWith('i:')) arkSelectedItem = token.slice(2);
        else arkSelectedItem = null;

        if (isDouble) {
          if (token.startsWith('a:')) { equipArmorToSlot(token.slice(2)); refreshFn(); return; }
          if (token.startsWith('w:')) { state.player.weaponId = token.slice(2); updateHUD(); refreshFn(); return; }
          if (token.startsWith('i:') && getTargetInvFn) {
            const tInv = getTargetInvFn();
            window.KNG.Taming.transferItem(state.inv, tInv, token.slice(2), 'all', targetMaxW, targetCreatureId);
            saveGame(true); refreshFn(); return;
          }
        }
        // In-place highlight + Inspector bar update (0ms lag, preserves scroll)
        body.querySelectorAll('[data-pcell]').forEach(c => c.classList.remove('sel', 'selected'));
        el.classList.add('sel', 'selected');
        if (qxBtn) qxBtn.disabled = false;
        if (dropBtn) dropBtn.disabled = !token.startsWith('i:');
        if (_v151 && _v151.renderSelectedItemBarHtml) {
          const leftCol = body.querySelector('.ark-left-col') || body;
          const oldBar = leftCol.querySelector('.ark-sel-detail');
          const nextHtml = _v151.renderSelectedItemBarHtml(state, token);
          if (oldBar) {
            oldBar.outerHTML = nextHtml;
            bindSelDetailActs(leftCol.querySelector('.ark-sel-detail'));
          } else if (nextHtml) {
            leftCol.insertAdjacentHTML('beforeend', nextHtml);
            bindSelDetailActs(leftCol.querySelector('.ark-sel-detail'));
          }
        }
      };
    });

    // Quick detail actions
    bindSelDetailActs(body);

    // Crafting Tab
    const techBtn = body.querySelector('#ark-open-tech');
    if (techBtn) techBtn.onclick = () => openModal('tech');
    body.querySelectorAll('[data-rec-pick]').forEach(el => {
      el.onclick = () => {
        arkSelectedRecipeIdx = Number(el.dataset.recPick);
        body.querySelectorAll('[data-rec-pick]').forEach(c => c.classList.remove('sel', 'selected'));
        el.classList.add('sel', 'selected');
        if (_v151 && _v151.renderRecipeDetailHtml) {
          const leftCol = body.querySelector('.ark-left-col') || body;
          const gridEl = leftCol.querySelector('.ark-item-grid');
          const prevScroll = gridEl ? gridEl.scrollTop : 0;
          const oldDet = leftCol.querySelector('.ark-bp-detail');
          const nextHtml = _v151.renderRecipeDetailHtml(state, arkSelectedRecipeIdx, {
            stationId, stationFilter: o.stationFilter || 'all', spdMult: getCraftSpeedFactor(stationId), getAvailMat
          });
          if (oldDet) {
            oldDet.outerHTML = nextHtml;
          } else {
            leftCol.insertAdjacentHTML('beforeend', nextHtml);
          }
          const newDet = leftCol.querySelector('.ark-bp-detail');
          if (newDet) {
            newDet.scrollTop = 0;
            bindRecipeDetailActs(newDet);
          }
          if (gridEl) gridEl.scrollTop = prevScroll;
        } else {
          refreshPreservingScroll();
        }
      };
    });
    bindRecipeDetailActs(body.querySelector('.ark-bp-detail') || body);

    // Center Column: Hero / Pet switch + 6 Equip Slots (double-tap unequip + drag-and-drop)
    body.querySelectorAll('[data-pct]').forEach(b => b.onclick = () => { petCenterTab = b.dataset.pct; refreshFn(); });
    body.querySelectorAll('[data-unequip-slot]').forEach(el => {
      let lastTap = 0;
      el.onclick = () => {
        if (performance.now() < (window.KNG._justDraggedUntil || 0)) return;
        const now = performance.now();
        if (now - lastTap < 340) {
          if (unequipSlot(el.dataset.unequipSlot)) refreshFn();
        }
        lastTap = now;
      };
      el.ondblclick = () => { if (unequipSlot(el.dataset.unequipSlot)) refreshFn(); };
    });

    // Right Column: Stat +1 / +10 toggle + continuous hold allocation
    const stepBtn = body.querySelector('#ark-stat-step');
    if (stepBtn) stepBtn.onclick = () => { arkStatStep = arkStatStep === 1 ? 10 : 1; refreshFn(); };
    const clearHold = () => { if (arkStatHoldTimer) { clearInterval(arkStatHoldTimer); arkStatHoldTimer = null; } };
    body.querySelectorAll('[data-bst]').forEach(b => {
      const allocOnce = () => {
        if (state.player.statPts <= 0) { clearHold(); return; }
        const n = Math.min(state.player.statPts, arkStatStep);
        state.player.statPts -= n;
        state.player.stats[b.dataset.bst] = (state.player.stats[b.dataset.bst] || 0) + n;
        recalcStats(); saveGame(true); updateHUD();
        // Fast text update during hold without full modal flicker
        const ptsBadge = body.querySelector('.ark-pts-head .badge');
        if (ptsBadge) ptsBadge.textContent = String(state.player.statPts);
      };
      b.onpointerdown = (ev) => {
        if (b.disabled) return;
        ev.preventDefault();
        allocOnce();
        clearHold();
        arkStatHoldTimer = setInterval(allocOnce, 140);
      };
      b.onpointerup = () => { clearHold(); refreshFn(); };
      b.onpointerleave = clearHold;
      b.onpointercancel = clearHold;
    });
    const rstBtn = body.querySelector('#bag-reset-pts');
    if (rstBtn) rstBtn.onclick = () => { showResetConfirm = true; openModal('stats'); };

    // Shared stack-conserving drop handler (used by BOTH HTML5 DnD & Pointer Events ArkPointerDrag!)
    const handleArkDrop = (zone, payload) => {
      if (!payload) return;
      const safeMove = (window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.safeMoveItemStack) || null;
      if (payload.src === 'hotbar' && zone === 'player' && typeof payload.hbIdx === 'number') {
        if (Array.isArray(state.hotbar)) state.hotbar[payload.hbIdx] = null;
        saveGame(true); updateHUD(); return;
      }
      if (zone && zone.startsWith('equip:') && payload.token) {
        const sk = zone.slice(6);
        if (payload.token.startsWith('a:')) { equipArmorToSlot(payload.token.slice(2), sk); refreshFn(); return; }
        if (sk === 'seal' && payload.token.startsWith('i:')) {
          const eqFn = window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.safeEquipOneFromStack;
          if (eqFn) eqFn(state.inv, payload.token.slice(2), state.player.equipSlots, 'seal');
          else state.player.equipSlots.seal = payload.token.slice(2);
          saveGame(true); refreshFn(); return;
        }
        if (sk === 'offhand' && (payload.token.startsWith('w:') || payload.token.startsWith('i:'))) {
          if (payload.token.startsWith('i:')) {
            const eqFn = window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.safeEquipOneFromStack;
            if (eqFn) eqFn(state.inv, payload.token.slice(2), state.player.equipSlots, 'offhand');
            else state.player.equipSlots.offhand = payload.token.slice(2);
          } else {
            state.player.equipSlots.offhand = payload.token.slice(2);
          }
          saveGame(true); refreshFn(); return;
        }
      }
      if (zone === 'ground' && payload.id) {
        const inv = payload.src === 'player' ? state.inv : (getTargetInvFn ? getTargetInvFn() : null);
        if (inv && (inv[payload.id] || 0) > 0) {
          const dropQty = payload.qty ? Math.min(inv[payload.id], payload.qty) : (window.KNG.splitHalfMode ? Math.max(1, Math.floor(inv[payload.id] / 2)) : inv[payload.id]);
          dropItemToGround(inv, payload.id, dropQty); refreshFn();
        }
        return;
      }
      if (!getTargetInvFn || !payload.id) return;
      const tInv = getTargetInvFn();
      const xferQty = payload.splitHalf ? undefined : (payload.qty || 'all');
      if (zone === 'target' && payload.src === 'player') {
        const pKind = payload.token && payload.token.startsWith('w:') ? 'weapon' : payload.token && payload.token.startsWith('a:') ? 'armor' : 'item';
        if (isPinnedOnHotbar(payload.id, pKind)) {
          toast(HOTBAR_PINNED_MSG, 'bad');
          return;
        }
        const res = safeMove
          ? safeMove(state.inv, tInv, payload.id, xferQty, { splitHalf: !!payload.splitHalf, targetMaxWeight: targetMaxW, targetCreatureId })
          : window.KNG.Taming.transferItem(state.inv, tInv, payload.id, xferQty || 'all', targetMaxW, targetCreatureId);
        if (res && res.full) toast('Kho đích không đủ tải trọng (đã giữ phần dư ở ô nguồn)!', 'bad');
        saveGame(true); refreshFn();
      } else if (zone === 'player' && payload.src === 'target') {
        if (safeMove) safeMove(tInv, state.inv, payload.id, xferQty, { splitHalf: !!payload.splitHalf });
        else window.KNG.Taming.transferItem(tInv, state.inv, payload.id, xferQty || 'all', null);
        saveGame(true); refreshFn();
      }
    };
    if (window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.ArkPointerDrag) {
      window.KNG.ArkHudOverhaul.ArkPointerDrag.init({
        onDropHotbar: (hbIdx, payload) => {
          if (payload.src === 'hotbar' && typeof payload.hbIdx === 'number' && payload.hbIdx >= 0) {
            const tmp = state.hotbar[hbIdx];
            state.hotbar[hbIdx] = state.hotbar[payload.hbIdx];
            state.hotbar[payload.hbIdx] = tmp;
            saveGame(true); updateHUD();
          } else if (payload.token) {
            assignTokenToHotbar(payload.token, hbIdx);
          }
        },
        onDropZone: (zone, payload) => handleArkDrop(zone, payload)
      });
    }
    drawArkPreviewCanvas(petCenterTab, o.petObj || state.activePet);
  }

  // ===== v1.4.0: UNIFIED 3-COLUMN ARK UI HELPERS (Filter, Search, kg Badge, Drag & Drop) =====
  let arkFilter = 'all', arkSearch = '', arkSelectedItem = null, arkSelectedSrc = 'player', arkCraftQty = 1, enhUseCharm = true;
  function getItemCat(id) {
    const it = window.KNG.ITEMS[id];
    if (!it) return 'mat';
    if (it.type === 'food' || it.type === 'util' || it.type === 'tame' || it.type === 'utility') return 'use';
    if (it.type === 'saddle' || it.type === 'gear' || it.type === 'tool') return 'eq';
    return 'mat';
  }
  function renderInvCells(invObj, srcTag, clickAttr, creatureId) {
    const entries = Object.entries(invObj || {}).filter(([id, q]) => {
      if (q <= 0 || !window.KNG.ITEMS[id]) return false;
      if (arkFilter !== 'all' && getItemCat(id) !== arkFilter) return false;
      if (arkSearch) {
        const nm = (window.KNG.ITEMS[id].name || id).toLowerCase();
        if (!nm.includes(arkSearch.toLowerCase()) && !id.toLowerCase().includes(arkSearch.toLowerCase())) return false;
      }
      return true;
    });
    if (!entries.length) return '<div class="ark-empty">Trống</div>';
    return entries.map(([id, q]) => {
      const it = window.KNG.ITEMS[id];
      const fac = (creatureId && _u143 && _u143.getPetWeightFactor) ? _u143.getPetWeightFactor(creatureId, id) : 1.0;
      const wt = Math.round(q * window.KNG.Taming.getItemWeight(id) * fac * 10) / 10;
      const redTag = fac < 1.0 ? ` (-${Math.round((1 - fac) * 100)}%)` : '';
      const sel = (arkSelectedItem === id && arkSelectedSrc === srcTag) ? 'sel' : '';
      return `<div class="ark-item-cell ${sel}" data-drag-src="${srcTag}" data-drag-id="${id}" data-drag-token="i:${id}" data-drag-qty="${q}" ${clickAttr}="${id}" title="${it.name} x${q} (${wt} kg${redTag})">
        <span class="wt">${wt}kg</span>
        <span class="ic">${hdIcon(id, it.icon, 26)}</span>
        <span class="qt">x${q}</span>
        <span class="nm">${it.name}</span>
      </div>`;
    }).join('');
  }
  function renderPlayerInvPane(extraBtnsHtml) {
    const pMaxW = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
    const pCurW = window.KNG.Taming.getInvWeight(state.inv);
    const pPct = Math.min(100, Math.round((pCurW / Math.max(1, pMaxW)) * 100));
    const sortLbl = arkSortMode === 'weight' ? 'kg' : arkSortMode === 'az' ? 'A-Z' : 'Loại';
    return `<div class="ark-col" data-drop-zone="player">
      <div class="ark-col-head"><span>🎒 TÚI NGƯỜI</span><button class="ark-sort-btn" data-ark-sort="player" title="Sắp xếp">⇅ ${sortLbl}</button></div>
      <div class="ark-weight-bar"><div class="wfill ${pPct>=95?'over':''}" style="width:${pPct}%"></div><span>${pCurW}/${pMaxW} kg</span></div>
      <div class="ark-filter-row">
        ${[['all','Tất cả'],['eq','Trang bị'],['use','Tiêu hao'],['mat','Nguyên liệu']].map(([k, lb]) => `<button class="pixel-btn ${arkFilter===k?'gold':''}" data-arkf="${k}">${lb}</button>`).join('')}
      </div>
      <input class="ark-search-input" id="ark-search" type="text" placeholder="🔍 Tìm vật phẩm..." value="${arkSearch.replace(/"/g,'&quot;')}">
      <div class="ark-btn-row">
        ${[[1,'x1'],[10,'x10'],['all','All']].map(([mv, lb]) => `<button class="pixel-btn ${arkTransferMult===mv?'gold':''}" data-trm="${mv}">${lb}</button>`).join('')}
        ${extraBtnsHtml || ''}
      </div>
      <div class="ark-item-grid">${renderInvCells(state.inv, 'player', 'data-pcell')}</div>
      <div class="ark-btn-row" style="margin-top:4px">
        <button class="pixel-btn" id="ark-split-btn" ${!arkSelectedItem?'disabled':''}>½ Tách</button>
        <button class="pixel-btn danger" id="ark-drop-btn" data-drop-zone="ground" ${!arkSelectedItem?'disabled':''}>🗑️ Vứt (O)</button>
      </div>
    </div>`;
  }
  function bindPlayerInvPane(body, refreshFn, getTargetInvFn, targetMaxW, targetCreatureId) {
    body.querySelectorAll('[data-ark-sort]').forEach(b => b.onclick = () => {
      const ord = ['cat', 'weight', 'az'];
      arkSortMode = ord[(ord.indexOf(arkSortMode) + 1) % ord.length];
      if (_u143 && _u143.sortInventoryKeys) {
        if (b.dataset.arkSort === 'player') state.inv = _u143.sortInventoryKeys(state.inv, arkSortMode);
        else if (getTargetInvFn) {
          const tInv = getTargetInvFn();
          const sorted = _u143.sortInventoryKeys(tInv, arkSortMode, targetCreatureId);
          Object.keys(tInv).forEach(k => delete tInv[k]);
          Object.assign(tInv, sorted);
        }
      }
      saveGame(true); refreshFn();
    });
    body.querySelectorAll('[data-arkf]').forEach(b => b.onclick = () => { arkFilter = b.dataset.arkf; refreshFn(); });
    const srch = body.querySelector('#ark-search');
    if (srch) srch.oninput = () => { arkSearch = srch.value; refreshFn(); const ns = document.getElementById('ark-search'); if (ns) { ns.focus(); ns.setSelectionRange(ns.value.length, ns.value.length); } };
    body.querySelectorAll('[data-trm]').forEach(b => b.onclick = () => { arkTransferMult = b.dataset.trm === 'all' ? 'all' : Number(b.dataset.trm); refreshFn(); });
    const doDrop = (src, id) => {
      const inv = src === 'player' ? state.inv : (getTargetInvFn ? getTargetInvFn() : null);
      if (!inv || !id || !(inv[id] > 0)) return;
      const qty = arkTransferMult === 'all' ? inv[id] : Math.min(inv[id], Number(arkTransferMult) || 1);
      dropItemToGround(inv, id, qty);
      if (!(inv[id] > 0)) arkSelectedItem = null;
      refreshFn();
    };
    const dropBtn = body.querySelector('#ark-drop-btn');
    if (dropBtn) dropBtn.onclick = () => doDrop(arkSelectedSrc, arkSelectedItem);
    const splitBtn = body.querySelector('#ark-split-btn');
    if (splitBtn) splitBtn.onclick = () => {
      const inv = arkSelectedSrc === 'player' ? state.inv : (getTargetInvFn ? getTargetInvFn() : null);
      if (!inv || !arkSelectedItem || (inv[arkSelectedItem] || 0) < 2) return;
      const half = Math.floor(inv[arkSelectedItem] / 2);
      dropItemToGround(inv, arkSelectedItem, half);
      refreshFn();
    };
    body.querySelectorAll('[data-pcell]').forEach(el => {
      el.onclick = () => {
        const id = el.dataset.pcell;
        arkSelectedItem = id; arkSelectedSrc = 'player';
        if (getTargetInvFn) {
          if (isPinnedOnHotbar(id, 'item')) {
            toast(HOTBAR_PINNED_MSG, 'bad');
            refreshFn();
            return;
          }
          const tInv = getTargetInvFn();
          const res = window.KNG.Taming.transferItem(state.inv, tInv, id, arkTransferMult, targetMaxW, targetCreatureId);
          if (res.full) toast('Kho đích không đủ tải trọng!', 'bad');
          saveGame(true);
        }
        refreshFn();
      };
    });
    // Pointer-Events Drag & Drop wiring (zero HTML5 draggable!)
    if (window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.ArkPointerDrag) {
      window.KNG.ArkHudOverhaul.ArkPointerDrag.init({
        onDropHotbar: (hbIdx, payload) => {
          if (payload.src === 'hotbar' && typeof payload.hbIdx === 'number' && payload.hbIdx >= 0) {
            const tmp = state.hotbar[hbIdx];
            state.hotbar[hbIdx] = state.hotbar[payload.hbIdx];
            state.hotbar[payload.hbIdx] = tmp;
            saveGame(true); updateHUD();
          } else if (payload.token) {
            assignTokenToHotbar(payload.token, hbIdx);
          }
        },
        onDropZone: (zone, payload) => {
          if (!payload || !payload.id) return;
          const safeMove = window.KNG.ArkHudOverhaul.safeMoveItemStack;
          if (zone === 'ground') {
            const inv = payload.src === 'player' ? state.inv : (getTargetInvFn ? getTargetInvFn() : null);
            if (inv && (inv[payload.id] || 0) > 0) {
              dropItemToGround(inv, payload.id, Math.min(inv[payload.id], payload.qty || inv[payload.id]));
              refreshFn();
            }
            return;
          }
          if (!getTargetInvFn) return;
          const tInv = getTargetInvFn();
          const xferQty = payload.splitHalf ? undefined : (payload.qty || 'all');
          if (zone === 'target' && payload.src === 'player') {
            if (isPinnedOnHotbar(payload.id, 'item')) {
              toast(HOTBAR_PINNED_MSG, 'bad');
              return;
            }
            safeMove(state.inv, tInv, payload.id, xferQty, { splitHalf: !!payload.splitHalf, targetMaxWeight: targetMaxW, targetCreatureId });
            saveGame(true); refreshFn();
          } else if (zone === 'player' && payload.src === 'target') {
            safeMove(tInv, state.inv, payload.id, xferQty, { splitHalf: !!payload.splitHalf });
            saveGame(true); refreshFn();
          }
        }
      });
    }
  }

  function getEdgeDistToPlayer(ent, spec) {
    if (!ent || !state || !state.player) return Infinity;
    return Math.max(0, Math.hypot(ent.x - state.player.x, ent.y - state.player.y) - 14 - getCreatureRadius(ent, spec));
  }

  const isPlayerImmune = () => {
    const p = state && state.player;
    return !!(p && (p.respawnShield > 0 || p.dashIframes > 0 || state.respawnTimer > 0 || state.gmGodMode));
  };

  function cleansePlayerStatuses(opts) {
    opts = opts || {};
    const p = state && state.player;
    if (!p) return;
    p.statusEffects = {};
    p.poisonTimer = 0;
    p.slowTimer = 0;
    p.stunTimer = 0;
    p.hitFlash = 0;
    p.armorBreak = 0;
    p._lastDotX = p.x; p._lastDotY = p.y;
    if (typeof recalcStats === 'function') recalcStats();
    if (opts.refill) {
      p.hp = p.maxHp;
      p.sta = p.maxSta;
      p.food = p.maxFood;
      p.oxy = 100;
    }
    if (opts.shield) {
      p.respawnShield = Math.max(p.respawnShield || 0, opts.shield);
    }
  }

  function clearSleepCombatState(e) {
    if (!e) return;
    e.aiTarget = null;
    e.combatTarget = null;
    e.target = null;
    e.provoked = 0;
    e.lungeT = 0;
    e.attackT = 0;
    e.chargeState = null;
    e.windupT = 0;
    e.castState = null;
    e.vx = 0;
    e.vy = 0;
    e.moving = false;
    e.torporFleeing = false;
  }

  function dropTargetsOnEntity(ent) {
    if (!ent) return;
    (state.pets || []).forEach(pet => {
      if (pet.combatTarget === ent) pet.combatTarget = null;
      if (pet.whistleTarget === ent) pet.whistleTarget = null;
      if (pet.aiTarget && pet.aiTarget.ref === ent) pet.aiTarget = null;
      if (pet.target === ent) pet.target = null;
    });
    if (state.whistleTarget && state.whistleTarget.ref === ent) state.whistleTarget = null;
    if (state.lastHitEntity === ent) state.lastHitEntity = null;
  }

  // 6-DoT Status Engine (max 3 stacks per type)
  function applyStatus(target, type, stacks, attackerId) {
    if (!target || !window.KNG.DOT_DEFS || !window.KNG.DOT_DEFS[type]) return;
    if (target === state.player) {
      if (isPlayerImmune()) return;
      const tr = state.player.armorTraits || {};
      const armNow = window.KNG.ARMORS.find(a => a.id === state.player.armorId);
      if ((tr.poisonImmune || (armNow && armNow.poisonImmune)) && (type === 'poison' || type === 'acid')) return;
      if ((tr.frostImmune || (armNow && armNow.frostImmune) || (state.player.coldResist || 0) >= 60) && type === 'frost') return;
    }
    const def = window.KNG.DOT_DEFS[type];
    if (!target.statusEffects) target.statusEffects = {};
    const cur = target.statusEffects[type];
    if (cur) {
      cur.stacks = Math.min(def.maxStacks || 3, cur.stacks + (stacks || 1));
      cur.timer = def.duration;
    } else {
      target.statusEffects[type] = { stacks: Math.min(def.maxStacks || 3, stacks || 1), timer: def.duration, tickAcc: 0, attackerId: attackerId || 'env' };
    }
  }

  function isTargetWet(x, y) {
    const z = window.KNG.ZONES[state.zoneId];
    return !!(state.diving || (!z.isLava && !z.isSky && isInWater(z, x, y)) || state.weather === 'rain' || state.weather === 'storm');
  }

  function tickStatuses(target, dt, isPlayer) {
    if (!target || !target.statusEffects) return;
    if (isPlayer && isPlayerImmune()) return;
    const wet = isTargetWet(target.x, target.y);
    Object.keys(target.statusEffects).forEach(k => {
      const st = target.statusEffects[k];
      const def = window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[k];
      if (!def) { delete target.statusEffects[k]; return; }
      // Water/rain/diving extinguishes burn immediately!
      if (k === 'burn' && wet) {
        delete target.statusEffects[k];
        floater(target.x, target.y - 34, '💧 Tắt lửa!', '#7ef2ff');
        return;
      }
      st.timer -= dt;
      st.tickAcc += dt;
      if (st.tickAcc >= def.tick) {
        st.tickAcc = 0;
        let dmg = 0;
        if (k === 'bleed') {
          const moved = Math.hypot((target.x || 0) - (target._lastDotX || target.x || 0), (target.y || 0) - (target._lastDotY || target.y || 0)) > 8;
          dmg = Math.max(2, Math.round((target.maxHp || 100) * def.pctHp * st.stacks * (moved ? def.moveBonus : 1)));
          spawnParticles(target.x, target.y - 6, 'dot', 3, '#ff3b5c');
        } else {
          dmg = Math.round((def.dmg || 8) * st.stacks);
          if (k === 'acid' && target.mecha) dmg = Math.round(dmg * def.mechaBonus);
          if (k === 'shock' && wet) {
            dmg = Math.round(dmg * def.wetMult);
            if (!isPlayer) {
              const near = state.entities.find(o => !o.dead && o !== target && Math.hypot(o.x - target.x, o.y - target.y) < 160);
              if (near) {
                state.fx.push({ line: true, x: target.x, y: target.y - 12, tx: near.x, ty: near.y - 12, color: '#ffe545', lineW: 3, life: 0.22, maxLife: 0.22 });
                near.hp -= Math.round(dmg * 0.6);
                floater(near.x, near.y - 30, `⚡-${Math.round(dmg * 0.6)}`, '#ffe545');
              }
            }
          }
        }
        target._lastDotX = target.x; target._lastDotY = target.y;
        if (isPlayer) {
          target.hp -= dmg;
          if (dmg > 0) target.lastDamagedAt = state.time;
          floater(target.x, target.y - 36, `${def.icon}-${dmg}`, def.color);
          if (target.hp <= 0) triggerDeathRespawn();
        } else if (!target.dead) {
          target.hp -= dmg;
          floater(target.x, target.y - 32, `${def.icon}-${dmg}`, def.color);
          if (target.hp <= 0) damageEntity(target, 1, { attackerId: st.attackerId });
        }
      }
      if (st.timer <= 0) delete target.statusEffects[k];
    });
  }

  function addItem(id, qty) { state.inv[id] = (state.inv[id] || 0) + (qty || 1); }
  window.KNG.addItem = addItem;
  window.KNG.grantExp = grantExp;
  window.KNG.saveGame = saveGame;
  window.KNG.updateHUD = updateHUD;

  function grantExp(amount, opts) {
    opts = opts || {};
    const ev = window.KNG.MP.getActiveEvent();
    const bmMult = (state.worldEvent && state.worldEvent.type === 'blood_moon' && state.worldEvent.endsAt > state.time) ? 2.0 : 1.0;
    const bbExp = getBestiaryBonuses().expMult;
    const wExpMult = opts.worldRateApplied ? 1.0 : getWorldRates().exp;
    const total = Math.round(amount * (ev && ev.id === 'x2_exp' ? 2 : 1) * bmMult * bbExp * wExpMult);
    const p = state.player;
    const cap = getPlayerMaxLevel();
    const prevLv = p.lv || 1;
    const arkBal = window.KNG.ArkBalance;
    if (arkBal && arkBal.grantBalancedExp) {
      const balRes = arkBal.grantBalancedExp(p, state.activePet, total, opts.source || 'combat', {
        isMounted: !!state.mounted,
        maxLevelCap: cap,
        skipPet: !!opts.skipPet
      });
      if (balRes.player && balRes.player.leveledUp) {
        for (let lvStep = prevLv + 1; lvStep <= p.lv; lvStep++) {
          toast(`🎉 Lên Lv.${lvStep}! (+3 Điểm Tiềm Năng, +1 Học Thức — mở [C] để cộng chỉ số)`, 'good');
          logChat(`[Thế giới] ${p.name} đạt cấp độ Lv.${lvStep}!`, 'sys');
        }
        if (window.KNG.Audio) window.KNG.Audio.play('levelup');
      }
      if (balRes.pet && balRes.pet.leveledUp) {
        toast(`⬆️ ${state.activePet.name} +${balRes.pet.levelsGained} điểm chờ! (Cấp cày +${balRes.pet.domesticLevel}/${balRes.pet.maxCap})`, 'good');
      }
    } else {
      if (total > 0) {
        p.score += total;
        p.exp += total;
      }
      while (p.exp >= p.maxExp && p.lv < cap) {
        p.exp -= p.maxExp; p.lv += 1;
        p.statPts += 3;
        p.techPts += 1;
        p.maxExp = window.KNG.getPlayerExpRequired
          ? window.KNG.getPlayerExpRequired(p.lv)
          : Math.round(88 + 26 * p.lv + 6.25 * p.lv * p.lv + 0.0155 * p.lv * p.lv * p.lv);
        toast(`🎉 Lên Lv.${p.lv}! (+3 Điểm Tiềm Năng, +1 Học Thức — mở [C] để cộng chỉ số)`, 'good');
        if (window.KNG.Audio) window.KNG.Audio.play('levelup');
        logChat(`[Thế giới] ${p.name} đạt cấp độ Lv.${p.lv}!`, 'sys');
      }
      if (p.lv >= cap && cap < ABSOLUTE_MAX_LEVEL && p.exp > p.maxExp) {
        p.exp = p.maxExp;
      }
      if (total > 0 && !opts.skipPet && state.activePet) window.KNG.Taming.grantPetExp(state.activePet, Math.round(total * 0.7), toast);
    }
    if (total > 0 && window.KNG.MP && window.KNG.MP.party.members.length > 0 && !window.KNG._sharingExp) {
      window.KNG.MP.shareExp(total, state.zoneId, p.name);
    }
  }

  function progressQuest(id, amt) {
    if (!state.dailyQuests) return;
    const q = state.dailyQuests.list.find(x => x.id === id);
    if (!q || q.claimed || q.prog >= q.goal) return;
    q.prog = Math.min(q.goal, q.prog + (amt || 1));
    if (q.prog >= q.goal) toast(`📜 Hoàn thành: ${q.title}!`, 'good');
    updateTrackerUI();
  }

  function updateBestiary(cid, field, elem) {
    if (!state.bestiary[cid]) state.bestiary[cid] = { seen: 0, killed: 0, tamed: 0, elements: [] };
    state.bestiary[cid][field] = (state.bestiary[cid][field] || 0) + 1;
    if (elem && !state.bestiary[cid].elements.includes(elem)) state.bestiary[cid].elements.push(elem);
  }

  function advanceTutorial(stepIdx) {
    if ((state.tutorialStep || 0) !== stepIdx) return;
    const step = (window.KNG.TUTORIAL_STEPS || [])[stepIdx];
    if (!step) return;
    state.tutorialStep = stepIdx + 1;
    grantExp(step.rewardExp || 100);
    Object.entries(step.rewardItems || {}).forEach(([k, v]) => addItem(k, v));
    toast(`✅ Hoàn thành Hướng Dẫn: ${step.title} (+${step.rewardExp} EXP)!`, 'good');
    updateTrackerUI(); saveGame(true);
  }

  function addTamedPet(spec, lv, element, methodLabel, effRatio, isHatched, opts) {
    const petOpts = Object.assign({}, opts, { zoneId: state.zoneId });
    const pet = window.KNG.Taming.createPetRecord(spec, lv, element, effRatio, petOpts);
    pet.hatched = !!isHatched;
    progressQuest('tame', 1);
    const zNowAdd = window.KNG.ZONES[state.zoneId];
    const aqAddChk = validateAquaticDeploy(spec, zNowAdd, state.player.x + 40, state.player.y + 20);
    if (!aqAddChk.ok || countDeployedPets() >= MAX_DEPLOYED_PETS) {
      pet.zoneId = null; // Keep safely in Cryopod if pure aquatic on dry land or >= 20 deployed
      state.pets.push(pet);
      if (!state.activePet) state.activePet = pet;
      updateBestiary(spec.id, 'tamed', element);
      const gObjA = window.KNG.GENDERS && window.KNG.GENDERS[pet.gender];
      const reason = !aqAddChk.ok ? 'là thủy sinh' : `đội hình ra trận đã đạt tối đa ${MAX_DEPLOYED_PETS} thú`;
      toast(`❄ ${gObjA ? gObjA.symbol + ' ' : ''}${pet.name} [Lv.${pet.lv}] ${reason} — đã cất an toàn vào Cryopod!`, 'info');
      if (window.KNG.Audio) window.KNG.Audio.play(isHatched ? 'hatch' : 'tame');
      saveGame(true);
      return pet;
    }
    const pos = findSafePetDeployPos(pet, state.player.x, state.player.y);
    pet.zoneId = state.zoneId;
    pet.x = pos.x; pet.y = pos.y;
    pet.anchorX = pos.x; pet.anchorY = pos.y;
    pet.vx = 0; pet.vy = 0; pet.stuckSec = 0;
    state.pets.push(pet);
    if (!state.activePet) state.activePet = pet;
    updateBestiary(spec.id, 'tamed', element);
    if (window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.vibrate) window.KNG.ArkSurvivalV220.vibrate('tame');
    const gObj = window.KNG.GENDERS && window.KNG.GENDERS[pet.gender];
    toast(`✅ Đã thuần hóa ${gObj ? gObj.symbol + ' ' : ''}${pet.name} [Lv.${pet.lv}] (${methodLabel})!`, 'good');
    if (window.KNG.Audio) window.KNG.Audio.play(isHatched ? 'hatch' : 'tame');
    logChat(`[Thuần hóa] ${spec.name} [Lv.${pet.lv}] gia nhập đội hình!`, 'sys');
    advanceTutorial(2);
    saveGame(true);
    return pet;
  }

  const isInWater = (z, x, y) => state.terrain ? state.terrain.isWater(x, y) : false;
  const getWaterDepthAt = (z, x, y) => (state.terrain && state.terrain.getWaterDepth) ? state.terrain.getWaterDepth(x, y) : (isInWater(z, x, y) ? 2 : 0);
  const isDeepWaterAt = (z, x, y) => getWaterDepthAt(z, x, y) >= 2;
  const isOnSkyVoid = (z, x, y) => state.terrain ? state.terrain.isSkyVoid(x, y) : false;
  const getElevationAt = (z, x, y) => state.terrain ? state.terrain.getElev(x, y) : 0;

  // ===== v1.8.9: PURE AQUATIC vs AMPHIBIOUS CLASSIFICATION & STRICT DIVING LOCK =====
  const AMPHIBIOUS_IDS = new Set(['giant_frog', 'giant_beaver', 'sarco', 'giant_turtle', 'spinosaurus', 'mecha_spino']);
  const PURE_AQUATIC_IDS = new Set(['coelacanth', 'electric_ray', 'megalodon', 'plesiosaur', 'tusoteuthis', 'mecha_megalodon', 'boss_leviathan']);
  function isAmphibiousSpecies(spec) {
    if (!spec) return false;
    const id = typeof spec === 'string' ? spec : (spec.id || spec.creatureId || '');
    if (AMPHIBIOUS_IDS.has(id)) return true;
    return !!(typeof spec === 'object' && (spec.amphibious || spec.isSemiAquatic));
  }
  function isPureAquaticSpecies(spec) {
    if (!spec) return false;
    const id = typeof spec === 'string' ? spec : (spec.id || spec.creatureId || '');
    if (AMPHIBIOUS_IDS.has(id)) return false;
    if (PURE_AQUATIC_IDS.has(id)) return true;
    const sp = typeof spec === 'string' ? (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[id]) || (window.KNG.BOSSES && window.KNG.BOSSES[id]) : spec;
    return !!(sp && sp.habitat === 'water' && !isAmphibiousSpecies(sp));
  }
  function canDiveAt(z, x, y) {
    if (!z || !z.canDive || z.isLava || z.isSky || z.isCave) return false;
    if (!state.terrain) return false;
    if (state.terrain.isDeepWater) return state.terrain.isDeepWater(x, y);
    return state.terrain.isWater(x, y);
  }
  function validateAquaticDeploy(spec, z, x, y) {
    if (!isPureAquaticSpecies(spec)) return { ok: true, msg: '' };
    const inDeep = !!(state.diving || (z && !z.isLava && !z.isSky && isDeepWaterAt(z, x, y)));
    if (!inDeep) {
      return { ok: false, msg: '⚠ Sinh vật thủy sinh chỉ có thể triệu hồi dưới vùng nước đủ sâu!' };
    }
    return { ok: true, msg: '' };
  }
  window.KNG.isAmphibiousSpecies = isAmphibiousSpecies;
  window.KNG.isPureAquaticSpecies = isPureAquaticSpecies;
  window.KNG.canDiveAt = canDiveAt;
  window.KNG.validateAquaticDeploy = validateAquaticDeploy;
  const getMargin = (z) => window.KNG.getBorderMargin ? window.KNG.getBorderMargin(z) : 140;
  const clampToPlayable = (z, x, y) => {
    const m = z.isCave ? 120 : (window.KNG.CLOSED_EDGE_MARGIN || 140);
    const nb = z.neighbors || {};
    const minX = nb.west ? 0 : m;
    const maxX = nb.east ? z.width : z.width - m;
    const minY = nb.north ? 0 : m;
    const maxY = nb.south ? z.height : z.height - m;
    return {
      x: Math.max(minX, Math.min(maxX, x)),
      y: Math.max(minY, Math.min(maxY, y))
    };
  };
  // Layered Sliding Collision: hard (buildings/cave walls) vs soft (trees/rocks — climbable/flyable)
  const HARD_STRUCTS = new Set(['tent', 'forge', 'smelter', 'alchemy_table', 'workbench', 'vault', 'incubator', 'enhancer', 'crystal_mine', 'sky_observatory', 'bio_hatchery', 'cryo_depot', 'mecha_foundry', 'beacon_tower', 'waypoint', 'abandoned_lab', 'broken_antenna']);
  const TREE_BULLDOZER_IDS = new Set(['trex', 'spinosaurus', 'allosaurus', 'mammoth', 'woolly_rhino', 'triceratops', 'stego', 'ankylosaurus', 'quetzal', 'fire_drake', 'ice_wyvern', 'aether_trike', 'mecha_stego', 'mecha_spino', 'aether_rex']);
  const ROCK_BREAKER_IDS = new Set(['ankylosaurus', 'woolly_rhino', 'mammoth', 'triceratops', 'pachy', 'mecha_stego', 'mecha_spino', 'aether_rex']);
  const DESTRUCT_TREES = new Set(['pine', 'oak', 'autumn', 'sakura', 'willow', 'bamboo', 'palm', 'big_green', 'big_snow', 'dead_tree', 'moss_log', 'fallen_log', 'desert_cactus', 'snow_pine', 'canopy_ancient', 'charred_tree', 'mangrove_tree', 'bush', 'tall_grass', 'fern_cluster', 'glow_shroom']);
  const DESTRUCT_ROCKS = new Set(['rock', 'vine_rock', 'jagged_rock']); // precious ores/crystals/obsidian stay protected!
  const CHARGE_BREAKER_IDS = new Set(['carno', 'elk', 'pachy', 'triceratops', 'woolly_rhino', 'aether_trike']);

  function tryDestroyEnvProps(actor, spec, opts) {
    if (!actor || state.diving) return 0;
    opts = opts || {};
    const cid = (spec && spec.id) || actor.creatureId || '';
    const isBoss = !!actor.isBoss;
    // ZERO-DROP RULE: trampling / charging / boss smashing NEVER yields items (only active harvesting does)
    const isCharge = !!opts.isCharge;
    const canTree = isBoss || TREE_BULLDOZER_IDS.has(cid) || (isCharge && CHARGE_BREAKER_IDS.has(cid));
    const canRock = isBoss || ROCK_BREAKER_IDS.has(cid) || (isCharge && CHARGE_BREAKER_IDS.has(cid));
    if (!canTree && !canRock && !isCharge) return 0;
    const radius = opts.radius || (isBoss ? 78 : 52);
    const active = !!opts.active || isBoss;
    let broke = 0;
    for (const pr of (state.props || [])) {
      if (pr.hp <= 0 || pr.border || pr.falling) continue;
      if (Math.hypot(pr.x - actor.x, pr.y - actor.y) > radius) continue;
      const isTr = DESTRUCT_TREES.has(pr.kind);
      const isRk = DESTRUCT_ROCKS.has(pr.kind);
      if (!isTr && !isRk) continue;
      if (!active) {
        if (isTr && !pr.shakeT) pr.shakeT = 0.25;
        continue;
      }
      const isSoftBush = pr.kind === 'bush' || pr.kind === 'tall_grass';
      if ((isTr && canTree) || (isRk && canRock) || (isCharge && isSoftBush)) {
        pr.hp = 0;
        pr.falling = { t: 0, dur: 0.25, dir: actor.x <= pr.x ? 1 : -1 };
        pr.regrowAt = state.time + (90 + Math.random() * 30) / Math.max(0.2, getWorldRates().resourceRespawn);
        broke++;
        const chipCol = isRk ? '#9aa5b4' : (pr.kind === 'bush' || pr.kind === 'tall_grass') ? '#4caf50' : '#8d6e4c';
        spawnParticles(pr.x, pr.y - 12, 'dot', isRk ? 7 : 6, chipCol);
        if (Math.hypot(pr.x - state.player.x, pr.y - state.player.y) < 380) {
          state.camShake = Math.max(state.camShake || 0, isBoss ? 0.14 : 0.08);
        }
      }
    }
    return broke;
  }

  // Friendly (player-mount / tamed pet) dash tick: Physics Charge, Predator Pounce, Barrel Roll (0% item drops when trampling)
  function tickFriendlyCharge(owner, zone, dt, opts) {
    if (!owner || owner.sleeping || owner.hackable || owner.isSleeping) { if (owner) owner.chargeState = null; return; }
    const cs = owner.chargeState;
    if (!cs || !zone) { owner.chargeState = null; return; }
    opts = opts || {};
    cs.timer -= dt; cs.elapsed = (cs.elapsed || 0) + dt;
    const cmv = moveWithSlide(zone, owner.x, owner.y, Math.cos(cs.ang) * cs.speed * dt, Math.sin(cs.ang) * cs.speed * dt, { flying: !!opts.flying || !!cs.barrelRoll, canClimb: !!opts.canClimb, radius: 16 });
    const blocked = !cs.barrelRoll && Math.hypot(cmv.x - owner.x, cmv.y - owner.y) < cs.speed * dt * 0.25;
    owner.x = cmv.x; owner.y = cmv.y; owner.moving = true;
    if (cs.pounce) {
      const pr = Math.min(1, cs.elapsed / (cs.dur || 0.31));
      owner.dropZ = 4 * (cs.peakZ || 28) * pr * (1 - pr);
    }
    if (cs.barrelRoll) {
      cs.fxCd = (cs.fxCd || 0) - dt;
      if (cs.fxCd <= 0) { cs.fxCd = 0.06; state.fx.push({ kind: 'barrel_roll', x: owner.x, y: owner.y - 18, r: 30, ang: cs.ang, color: cs.color || '#d8f6ff', life: 0.3, maxLife: 0.3 }); }
    } else if (!(owner === state.player && state.flying)) {
      tryDestroyEnvProps(owner, cs.spec, { active: true, isCharge: true, radius: 64 });
    }
    const hitR = cs.barrelRoll ? 52 : cs.pounce ? 46 : 44;
    (state.entities || []).forEach(e => {
      if (e.dead || e.sleeping || e.hackable || cs.hitIds.includes(e.id)) return;
      if (Math.hypot(e.x - owner.x, e.y - owner.y) > hitR * (e.scale || 1)) return;
      cs.hitIds.push(e.id);
      damageEntity(e, cs.dmg, { attackerId: cs.attackerId, color: cs.color, bleed: cs.status === 'bleed' });
      if (cs.status && cs.status !== 'bleed') applyStatus(e, cs.status, 1, cs.attackerId);
      if (cs.stunDur && !e.isBoss) e.stunTimer = Math.max(e.stunTimer || 0, cs.stunDur);
      if (cs.slowDur) e.slowTimer = Math.max(e.slowTimer || 0, cs.slowDur);
      if (!e.isBoss) {
        const kb = (cs.knockback || 40) * 0.6;
        const mvE = moveWithSlide(zone, e.x, e.y, Math.cos(cs.ang) * kb, Math.sin(cs.ang) * kb, { flying: e.habitat === 'air', radius: 14 });
        e.x = mvE.x; e.y = mvE.y;
      }
      if (cs.pounce) {
        state.fx.push({ kind: 'claw', x: e.x, y: e.y - 12, color: cs.color || '#fff6b8', life: 0.26, maxLife: 0.26 });
        cs.timer = Math.min(cs.timer, 0.05);
      }
      if (cs.empBurst) { applyStatus(e, 'shock', 1, cs.attackerId); state.fx.push({ kind: 'roar', x: e.x, y: e.y, r: 95, color: '#2ae8ff', life: 0.3, maxLife: 0.3 }); }
    });
    if (blocked || cs.timer <= 0) {
      if (blocked) spawnParticles(owner.x, owner.y, 'dot', 8, '#e6d8be');
      if (cs.pounce) owner.dropZ = 0;
      owner.chargeState = null;
    }
  }
  function collidesAt(z, x, y, opts) {
    opts = opts || {};
    const isFly = !!opts.flying;
    const isClimb = !!opts.canClimb;
    const r = opts.radius || 14;
    if (isFly && !z.isCave) return { hit: false, soft: false };
    // Hard Camp buildings & ruins (1.6s immunity after Waypoint teleport!)
    if (!state.diving && !(state.tpPassThroughTimer > 0)) {
      for (const st of (z.structures || [])) {
        if (!HARD_STRUCTS.has(st.type)) continue;
        if (st.type === 'waypoint') {
          if (Math.abs(x - st.x) < 24 && y > st.y - 24 && y < st.y + 10) return { hit: true, soft: false };
          continue;
        }
        if (Math.abs(x - st.x) < 42 + r && y > st.y - 44 && y < st.y + 8) return { hit: true, soft: false };
      }
      // Cave archway side rock flanks (leave center front doorway open!)
      for (const pt of (z.portals || [])) {
        if (!pt.cave) continue;
        if (y > pt.y - 74 && y < pt.y + 10) {
          if ((x > pt.x - 70 && x < pt.x - 24) || (x > pt.x + 24 && x < pt.x + 70)) return { hit: true, soft: false };
          if (y < pt.y - 36 && Math.abs(x - pt.x) < 28) return { hit: true, soft: false };
        }
      }
    }
    if (!isFly && isOnSkyVoid(z, x, y)) return { hit: true, soft: false };
    if (opts.pureAquatic && !state.diving && state.terrain && state.terrain.getWaterDepth) {
      const minD = state.terrain.hasDeepWaterTiles ? 2 : 1;
      if (state.terrain.getWaterDepth(x, y) < minD) return { hit: true, soft: false, shoreBlock: true };
    }
    // Soft props: tree trunks & rocks (blocked for walkers; climbers climb over w/ lift; flyers fly over)
    let onSoft = false;
    if (!state.diving) {
      for (const pr of (state.props || [])) {
        if (pr.hp <= 0 || pr.kind === 'tall_grass' || pr.kind === 'bush' || pr.kind === 'loose_stone' || pr.kind === 'moss_patch' || pr.kind === 'fern_cluster' || pr.kind === 'seaweed_kelp' || pr.kind === 'fossil_ammonite' || pr.kind === 'fossil_spine') continue;
        if (pr.kind === 'fallen_log') {
          if (Math.abs(x - pr.x) < 42 + r * 0.4 && Math.abs(y - pr.y) < 14 + r * 0.4) {
            if (!isClimb) return { hit: true, soft: true };
            onSoft = true;
          }
          continue;
        }
        if (pr.kind === 'towering_peak') {
          if (Math.hypot(x - pr.x, (y - pr.y) * 1.4) < 56 + r * 0.5) {
            return { hit: true, soft: false };
          }
          continue;
        }
        const prR = window.KNG.getNodeCollisionRadius
          ? window.KNG.getNodeCollisionRadius(pr, z.id)
          : (['rock','alloy','ruin_scrap','metal_node','crystal_node','obsidian_node','sulfur','vine_rock','moss_log','glow_shroom','jagged_rock','obsidian_spire','crystal_cluster','fossil_skull','fossil_ribcage','fossil_jaw_claw'].includes(pr.kind) ? 22 : 18);
        if (prR <= 0) continue;
        if (Math.hypot(x - pr.x, y - pr.y) < prR + r * 0.55) {
          if (!isClimb) return { hit: true, soft: true };
          onSoft = true;
        }
      }
    }
    return { hit: false, soft: onSoft };
  }
  function isSolidBuildingStruct(st) {
    return !!(st && (HARD_STRUCTS.has(st.type) || st.type === 'merchant_shop'));
  }
  function getBuildingRect(st) {
    if (st.type === 'waypoint') {
      return { left: st.x - 24, right: st.x + 24, top: st.y - 24, bottom: st.y + 10 };
    }
    return { left: st.x - 42, right: st.x + 42, top: st.y - 44, bottom: st.y + 8 };
  }
  function isInsideBuildingPadded(z, x, y, radius, pad) {
    if (!z || !Array.isArray(z.structures)) return false;
    const p = (radius || 0) + (pad || 0);
    for (let i = 0; i < z.structures.length; i++) {
      const st = z.structures[i];
      if (!isSolidBuildingStruct(st)) continue;
      const rc = getBuildingRect(st);
      if (x > rc.left - p && x < rc.right + p && y > rc.top - p && y < rc.bottom + p) return true;
    }
    return false;
  }
  function findSafePetDeployPos(pet, originX, originY) {
    const zNow = window.KNG.ZONES[state.zoneId];
    const ox = typeof originX === 'number' ? originX : (state.player ? state.player.x : 0);
    const oy = typeof originY === 'number' ? originY : (state.player ? state.player.y : 0);
    if (!zNow) return { x: Math.round(ox), y: Math.round(oy) };
    const sp = (pet && window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pet.creatureId]) || (pet && pet.spec) || {};
    const sizeTier = Number(sp.sizeTier) || 2;
    const petR = Math.max(24, Math.min(46, Math.round(18 + sizeTier * 7)));
    const isFly = !!(pet && pet.habitat === 'air' && !zNow.isCave);
    const pureAq = isPureAquaticSpecies(sp || pet);

    let prefAng = (state.player && typeof state.player.aimAngle === 'number') ? state.player.aimAngle : 0;
    let nearSt = null, nearD = 220;
    (zNow.structures || []).forEach(st => {
      if (!isSolidBuildingStruct(st)) return;
      const d = Math.hypot(st.x - ox, st.y - oy);
      if (d < nearD) { nearD = d; nearSt = st; }
    });
    if (nearSt) prefAng = Math.atan2(oy - nearSt.y, ox - nearSt.x);

    const angs = [];
    for (let ai = 0; ai < 12; ai++) {
      angs.push(prefAng + (ai * Math.PI * 2) / 12);
    }
    angs.sort((a, b) => {
      const da = Math.abs(Math.atan2(Math.sin(a - prefAng), Math.cos(a - prefAng)));
      const db = Math.abs(Math.atan2(Math.sin(b - prefAng), Math.cos(b - prefAng)));
      return da - db;
    });

    const radii = [65, 95, 130, 170];
    for (let ri = 0; ri < radii.length; ri++) {
      const rad = radii[ri];
      for (let ai = 0; ai < angs.length; ai++) {
        const tx = Math.round(ox + Math.cos(angs[ai]) * rad);
        const ty = Math.round(oy + Math.sin(angs[ai]) * rad);
        if (tx < 60 || tx > zNow.width - 60 || ty < 60 || ty > zNow.height - 60) continue;
        if (!validateAquaticDeploy(sp || pet, zNow, tx, ty).ok) continue;
        if (isInsideBuildingPadded(zNow, tx, ty, petR, 18)) continue;
        if (collidesAt(zNow, tx, ty, { radius: petR, flying: isFly, pureAquatic: pureAq }).hit) continue;
        return { x: tx, y: ty };
      }
    }
    return { x: Math.round(state.player ? state.player.x : ox), y: Math.round(state.player ? state.player.y : oy) };
  }
  function deployPetSafely(pt, originX, originY) {
    if (!pt) return { ok: false, msg: 'Không tìm thấy thú!' };
    if (pt.zoneId === null && countDeployedPets() >= MAX_DEPLOYED_PETS) {
      return { ok: false, msg: `⚠️ Đội hình ra trận đã đạt tối đa ${MAX_DEPLOYED_PETS} thú! Hãy thu bớt vào Cryopod.` };
    }
    const spC = (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[pt.creatureId]) || pt;
    const zNow = window.KNG.ZONES[state.zoneId];
    const pos = findSafePetDeployPos(pt, originX, originY);
    const aqChk = validateAquaticDeploy(spC, zNow, pos.x, pos.y);
    if (!aqChk.ok) return aqChk;
    pt.zoneId = state.zoneId;
    pt.x = pos.x;
    pt.y = pos.y;
    pt.anchorX = pos.x;
    pt.anchorY = pos.y;
    pt.vx = 0;
    pt.vy = 0;
    pt.stuckSec = 0;
    pt.resting = false;
    if (pt.cryoStoredWithPod) {
      addItem('cryopod', 1);
      pt.cryoStoredWithPod = false;
    }
    return { ok: true, pos };
  }
  function unstickPetFromBuildings(pet, zone, sp) {
    if (!pet || !zone || !Array.isArray(zone.structures) || state.diving) return false;
    if (pet.habitat === 'air' && !zone.isCave) return false;
    const sizeTier = Number((sp && sp.sizeTier) || 2);
    const petR = Math.max(24, Math.min(46, Math.round(18 + sizeTier * 7)));
    let moved = false;
    for (let i = 0; i < zone.structures.length; i++) {
      const st = zone.structures[i];
      if (!isSolidBuildingStruct(st)) continue;
      const rc = getBuildingRect(st);
      const pad = 12;
      if (pet.x > rc.left && pet.x < rc.right && pet.y > rc.top && pet.y < rc.bottom) {
        const dLeft = Math.abs(pet.x - rc.left);
        const dRight = Math.abs(rc.right - pet.x);
        const dTop = Math.abs(pet.y - rc.top);
        const dBottom = Math.abs(rc.bottom - pet.y);
        const minD = Math.min(dLeft, dRight, dTop, dBottom);
        if (minD === dLeft) pet.x = Math.round(rc.left - petR * 0.6 - pad);
        else if (minD === dRight) pet.x = Math.round(rc.right + petR * 0.6 + pad);
        else if (minD === dTop) pet.y = Math.round(rc.top - petR * 0.6 - pad);
        else pet.y = Math.round(rc.bottom + petR * 0.6 + pad);
        if (pet.moveMode === 'stay') { pet.anchorX = pet.x; pet.anchorY = pet.y; }
        pet.vx = 0; pet.vy = 0; pet.stuckSec = 0;
        moved = true;
      }
    }
    return moved;
  }
  window.KNG.findSafePetDeployPos = findSafePetDeployPos;
  window.KNG.unstickPetFromBuildings = unstickPetFromBuildings;
  function moveWithSlide(z, x, y, dx, dy, opts) {
    opts = opts || {};
    const cX = clampToPlayable(z, x + dx, y);
    const cliffX = !opts.flying && !state.diving && state.terrain && state.terrain.isCliffBlocked && state.terrain.isCliffBlocked(x, y, cX.x, y);
    const edgeDropX = !!(opts.edgeGuard && state.terrain && state.terrain.getElev(x, y) >= 1 && state.terrain.getElev(cX.x, y) < state.terrain.getElev(x, y) && !state.terrain.isRamp(cX.x, y));
    const resX = collidesAt(z, cX.x, y, opts);
    const nx = (resX.hit || edgeDropX || (cliffX && !opts.canClimb)) ? x : cX.x;
    const cY = clampToPlayable(z, nx, y + dy);
    const cliffY = !opts.flying && !state.diving && state.terrain && state.terrain.isCliffBlocked && state.terrain.isCliffBlocked(nx, y, nx, cY.y);
    const edgeDropY = !!(opts.edgeGuard && state.terrain && state.terrain.getElev(nx, y) >= 1 && state.terrain.getElev(nx, cY.y) < state.terrain.getElev(nx, y) && !state.terrain.isRamp(nx, cY.y));
    const resY = collidesAt(z, nx, cY.y, opts);
    const ny = (resY.hit || edgeDropY || (cliffY && !opts.canClimb)) ? y : cY.y;
    return { x: nx, y: ny, climbing: !!(resX.soft || resY.soft || (cliffX && opts.canClimb) || (cliffY && opts.canClimb)) };
  }
  function resolveFreePosition(z, x, y, opts) {
    const c0 = clampToPlayable(z, x, y);
    if (!collidesAt(z, c0.x, c0.y, opts).hit) return c0;
    for (const r of [36, 68, 104, 148, 200]) {
      for (let i = 0; i < 12; i++) {
        const a = i * (Math.PI * 2 / 12);
        const c = clampToPlayable(z, c0.x + Math.cos(a) * r, c0.y + Math.sin(a) * r);
        if (!collidesAt(z, c.x, c.y, opts).hit) return c;
      }
    }
    return c0;
  }

  const findSafeArrivalPos = (z, x, y, props, terrain, opts) => {
    const clamped = clampToPlayable(z, x, y);
    const keepWater = !!(opts && opts.wasInWater && z.isOcean);
    const blocked = (px, py) => {
      if (!state.flying && z.isLava && terrain && terrain.isWater(px, py)) return true;
      if (!state.flying && terrain && terrain.isSkyVoid(px, py)) return true;
      if (!keepWater && !state.flying && !z.isOcean && terrain && terrain.isWater && terrain.isWater(px, py)) return true;
      return (props || []).some(pr => pr.hp > 0 && pr.kind !== 'tall_grass' && pr.kind !== 'loose_stone' && Math.hypot(pr.x - px, pr.y - py) < 56);
    };
    if (!blocked(clamped.x, clamped.y)) return clamped;
    for (const r of [56, 96, 140, 190, 240]) {
      for (let i = 0; i < 12; i++) {
        const a = i * (Math.PI * 2 / 12);
        const c = clampToPlayable(z, clamped.x + Math.cos(a) * r, clamped.y + Math.sin(a) * r);
        if (!blocked(c.x, c.y)) return c;
      }
    }
    return clamped;
  };
  const checkEdgeTransition = (z, p) => {
    if (!z || !z.neighbors || state.portalCooldown > 0) return;
    const d = window.KNG.EDGE_CROSS_DIST || 20;
    const nb = z.neighbors;
    const wasInWater = !!(state.swimming || state.diving || (state.terrain && state.terrain.isWater && state.terrain.isWater(p.x, p.y)));
    const go = (dir, txFn, tyFn) => {
      const targetId = nb[dir];
      const tz = targetId && window.KNG.ZONES[targetId];
      if (!tz) return false;
      state.portalCooldown = 0.85;
      enterZone(targetId, Math.round(txFn(tz)), Math.round(tyFn(tz)), { isEdge: true, wasInWater });
      return true;
    };
    if (p.y <= d && nb.north) go('north', tz => (p.x / z.width) * tz.width, tz => tz.height - 72);
    else if (p.y >= z.height - d && nb.south) go('south', tz => (p.x / z.width) * tz.width, () => 72);
    else if (p.x <= d && nb.west) go('west', tz => tz.width - 72, tz => (p.y / z.height) * tz.height);
    else if (p.x >= z.width - d && nb.east) go('east', () => 72, tz => (p.y / z.height) * tz.height);
  };
  const clampCamera = (z) => {
    if (!z || !state) return;
    const vw = viewW || window.innerWidth, vh = viewH || window.innerHeight;
    const camLeft = z.width <= vw ? (z.width - vw) / 2 : Math.max(0, Math.min(state.camX - vw / 2, z.width - vw));
    const camTop = z.height <= vh ? (z.height - vh) / 2 : Math.max(0, Math.min(state.camY - vh / 2, z.height - vh));
    state.camX = camLeft + vw / 2;
    state.camY = camTop + vh / 2;
  };

  // Organic Ecosystem Clustering (lush groves, moss logs, glowing shrooms, vine rocks, tall grass + closed-edge barriers ONLY!)
  function spawnLooseStonesForZone(zone, props, terrain, opts) {
    if (!zone || !props || !terrain || zone.isSky) return 0;
    opts = opts || {};
    const m = getMargin(zone);
    const nb = zone.neighbors || {};
    const minX = nb.west ? 120 : m + 40;
    const maxX = nb.east ? zone.width - 120 : zone.width - m - 40;
    const minY = nb.north ? 120 : m + 40;
    const maxY = nb.south ? zone.height - 120 : zone.height - m - 40;
    const areaScale = (zone.width * zone.height) / (5000 * 5000);
    const targetCount = opts.targetCount || (zone.isCave ? 30 : zone.id === 'camp' ? 36 : Math.min(220, Math.max(140, Math.round(140 * areaScale))));
    let seed = (zone.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) * 193 + (opts.seedOffset || 17)) >>> 0;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const existing = props.filter(pr => pr && pr.kind === 'loose_stone');
    let placed = 0, tries = 0;
    const isValid = (lx, ly) => {
      if (lx < minX || lx > maxX || ly < minY || ly > maxY) return false;
      if (terrain.isWater(lx, ly) || terrain.isSkyVoid(lx, ly)) return false;
      if (zone.id === 'camp' && Math.hypot(lx - zone.width * 0.5, ly - zone.height * 0.5) < 920) return false;
      if ((zone.portals || []).some(pt => Math.hypot(pt.x - lx, pt.y - ly) < 140)) return false;
      if ((zone.structures || []).some(st => Math.hypot(st.x - lx, st.y - ly) < 90)) return false;
      return true;
    };
    const pushCluster = (cx, cy) => {
      const members = 2 + Math.floor(rand() * 2); // cụm 2–3 viên tự nhiên
      for (let i = 0; i < members && placed < targetCount; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = i === 0 ? 0 : (22 + rand() * 32);
        const lx = cx + Math.cos(ang) * rad;
        const ly = cy + Math.sin(ang) * rad;
        if (!isValid(lx, ly)) continue;
        if (existing.some(pt => Math.hypot(pt.x - lx, pt.y - ly) < 20)) continue;
        const stone = { x: lx, y: ly, kind: 'loose_stone', hp: 10, maxHp: 10, seed: Math.floor(rand() * 10000) };
        props.push(stone);
        existing.push(stone);
        placed++;
      }
    };
    if (opts.nearPlayer && state && state.player) {
      let nearPlaced = 0, nearTries = 0;
      const nearGoal = opts.nearGoal || 6;
      while (nearPlaced < nearGoal && nearTries < 80 && placed < targetCount) {
        nearTries++;
        const a = rand() * Math.PI * 2;
        const d = 140 + rand() * 240;
        const cx = state.player.x + Math.cos(a) * d;
        const cy = state.player.y + Math.sin(a) * d;
        if (!isValid(cx, cy)) continue;
        const before = placed;
        pushCluster(cx, cy);
        nearPlaced += (placed - before);
      }
    }
    const maxTries = targetCount * 8;
    while (placed < targetCount && tries < maxTries) {
      tries++;
      const cx = minX + rand() * Math.max(100, maxX - minX);
      const cy = minY + rand() * Math.max(100, maxY - minY);
      if (!isValid(cx, cy)) continue;
      if (existing.some(pt => Math.hypot(pt.x - cx, pt.y - cy) < 72)) continue;
      pushCluster(cx, cy);
    }
    return placed;
  }

  function ensureLooseStonesInCurrentZone() {
    if (!state || !state.zoneId) return 0;
    const zone = window.KNG.ZONES[state.zoneId];
    if (!zone || zone.isSky || zone.id === 'deep_ocean') return 0;
    if (!Array.isArray(state.props)) state.props = [];
    const terrain = state.terrain || (window.KNG.Render && window.KNG.Render.buildZoneTerrain && window.KNG.Render.buildZoneTerrain(zone));
    if (!terrain) return 0;
    const areaScale = (zone.width * zone.height) / (5000 * 5000);
    const desired = zone.isCave ? 30 : zone.id === 'camp' ? 36 : Math.min(220, Math.max(140, Math.round(140 * areaScale)));
    const curCount = state.props.filter(pr => pr && pr.kind === 'loose_stone').length;
    let added = 0;
    if (curCount < Math.round(desired * 0.65)) {
      added += spawnLooseStonesForZone(zone, state.props, terrain, { targetCount: Math.max(6, desired - curCount), nearPlayer: true, nearGoal: 6, seedOffset: 97 });
    }
    if (state.player) {
      const nearNow = state.props.filter(pr => pr && pr.kind === 'loose_stone' && Math.hypot(pr.x - state.player.x, pr.y - state.player.y) <= 380).length;
      if (nearNow < 5) {
        added += spawnLooseStonesForZone(zone, state.props, terrain, { targetCount: 6 - nearNow, nearPlayer: true, nearGoal: 6 - nearNow, seedOffset: 211 });
      }
    }
    return added;
  }

  function buildPropsForZone(zone) {
    const props = [], flowers = [];
    const terrain = state.terrain || window.KNG.Render.buildZoneTerrain(zone);
    const sb = zone.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    let seed = sb * 137;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const flora = zone.flora && zone.flora.length ? zone.flora : ['rock'];
    const m = getMargin(zone);
    const nb = zone.neighbors || {};
    const minX = nb.west ? 120 : m + 40;
    const maxX = nb.east ? zone.width - 120 : zone.width - m - 40;
    const minY = nb.north ? 120 : m + 40;
    const maxY = nb.south ? zone.height - 120 : zone.height - m - 40;
    const areaScale = (zone.width * zone.height) / (5000 * 5000);
    const numClusters = zone.isCave ? 6 : zone.id === 'camp' ? 8 : Math.min(56, Math.max(18, Math.round(28 * areaScale)));
    for (let c = 0; c < numClusters; c++) {
      const cx = minX + rand() * Math.max(100, maxX - minX);
      const cy = minY + rand() * Math.max(100, maxY - minY);
      if (terrain.isWater(cx, cy) || terrain.isSkyVoid(cx, cy)) continue;
      if (zone.id === 'camp' && Math.hypot(cx - zone.width * 0.5, cy - zone.height * 0.5) < 960) continue;
      if ((zone.portals || []).some(pt => Math.hypot(pt.x - cx, pt.y - cy) < 180)) continue;
      if ((window.KNG.SEAL_GATES || []).some(g => g.zoneId === zone.id && Math.hypot(g.x - cx, g.y - cy) < 280)) continue;
      if ((zone.underwaterStructures || []).some(u => u.type === 'abyss_temple' && Math.hypot(u.x - cx, u.y - cy) < 280)) continue;
      const elev = terrain.getElev(cx, cy);
      const nearCave = (zone.portals || []).some(pt => pt.cave && Math.hypot(pt.x - cx, pt.y - cy) < 620);
      // Elevation-based resource distribution: lowlands=trees/bushes/rock, highlands/caves=rich ores!
      const rockChance = zone.isCave ? 1.0 : (elev >= 2 || nearCave) ? 0.55 : elev === 1 ? 0.42 : 0.20;
      const isRockCluster = rand() < rockChance;
      const pickRockKind = () => {
        const highBonus = elev >= 1 || nearCave;
        if (zone.id === 'steel_ruins' || zone.id === 'cave_core') return rand() < (highBonus ? 0.68 : 0.55) ? 'ruin_scrap' : 'metal_node';
        if (zone.id === 'volcano_ash') { const r = rand(); return r < (highBonus ? 0.55 : 0.40) ? 'obsidian_node' : r < 0.82 ? 'sulfur' : 'metal_node'; }
        if (zone.id === 'snow_peaks' || zone.id === 'cave_ice' || zone.id === 'sky_islands') { const r = rand(); return r < (highBonus ? 0.62 : 0.42) ? 'crystal_node' : r < 0.82 ? 'metal_node' : 'rock'; }
        if (zone.id === 'rocky_mountains' || zone.id === 'cave_mountain' || zone.id === 'redwood_steppe') { const r = rand(); return r < (highBonus ? 0.52 : 0.36) ? 'metal_node' : r < 0.78 ? 'rock' : 'crystal_node'; }
        const r = rand();
        if (highBonus) return r < 0.48 ? 'metal_node' : r < 0.85 ? 'rock' : 'crystal_node';
        return r < 0.78 ? 'rock' : r < 0.90 ? 'metal_node' : 'vine_rock';
      };
      const baseKind = isRockCluster
        ? pickRockKind()
        : (terrain.isSand(cx, cy) && zone.isOcean ? 'palm' : (!zone.isCave && rand() < 0.2 ? 'bush' : flora[Math.floor(rand() * flora.length)]));
      const members = isRockCluster ? 3 + Math.floor(rand() * 3) : baseKind === 'bush' ? 3 + Math.floor(rand() * 2) : 4 + Math.floor(rand() * 4);
      for (let m2 = 0; m2 < members; m2++) {
        const a = rand() * Math.PI * 2, r = 34 + rand() * 140;
        const x = Math.max(minX, Math.min(maxX, cx + Math.cos(a) * r));
        const y = Math.max(minY, Math.min(maxY, cy + Math.sin(a) * r));
        if (terrain.isWater(x, y) || terrain.isSkyVoid(x, y)) continue;
        props.push({ x, y, kind: baseKind, hp: 60, maxHp: 60 });
      }
      // Rải thêm 1–2 viên đá vụn tự nhiên quanh rìa các cụm đá tảng (45–95px)
      if (!zone.isSky && (baseKind === 'rock' || baseKind === 'vine_rock')) {
        const extraStones = 1 + Math.floor(rand() * 2);
        for (let es = 0; es < extraStones; es++) {
          const sa = rand() * Math.PI * 2, sr = 45 + rand() * 50;
          const sx = Math.max(minX, Math.min(maxX, cx + Math.cos(sa) * sr));
          const sy = Math.max(minY, Math.min(maxY, cy + Math.sin(sa) * sr));
          if (terrain.isWater(sx, sy) || terrain.isSkyVoid(sx, sy)) continue;
          if (zone.id === 'camp' && Math.hypot(sx - zone.width * 0.5, sy - zone.height * 0.5) < 920) continue;
          props.push({ x: sx, y: sy, kind: 'loose_stone', hp: 10, maxHp: 10, seed: Math.floor(rand() * 10000) });
        }
      }
      // Lush ecological accents around groves (bush, mossy logs, glowing mushrooms, tall grass)
      if (!zone.isOcean && !zone.isSky && rand() < 0.72) {
        const ex = cx + (rand() - 0.5) * 160, ey = cy + (rand() - 0.5) * 160;
        if (!terrain.isWater(ex, ey) && !terrain.isSkyVoid(ex, ey) && (zone.id !== 'camp' || Math.hypot(ex - zone.width * 0.5, ey - zone.height * 0.5) > 960)) {
          const eco = zone.isCave || zone.id === 'swamp' ? 'glow_shroom' : rand() < 0.38 ? 'bush' : rand() < 0.65 ? 'moss_log' : rand() < 0.85 ? 'tall_grass' : 'glow_shroom';
          props.push({ x: Math.max(minX, Math.min(maxX, ex)), y: Math.max(minY, Math.min(maxY, ey)), kind: eco, hp: 35, maxHp: 35 });
        }
      }
    }
    // Mảnh đá vụn nhặt tay chuẩn ARK (loose_stone, cụm 2-3 viên, không chặn va chạm)
    if (!zone.isSky) {
      spawnLooseStonesForZone(zone, props, terrain, {});
    }
    // Dense impassable natural border trees/boulders ONLY on closed continent-end edges (open edges remain free!)
    if (!zone.isCave && !zone.isSky && !zone.isOcean) {
      const step = 104;
      const borderKind = () => {
        if (rand() < 0.32) return zone.id === 'steel_ruins' ? 'ruin_scrap' : zone.id === 'volcano_ash' ? 'obsidian_node' : 'rock';
        return flora[Math.floor(rand() * flora.length)];
      };
      for (let bx = 48; bx < zone.width - 48; bx += step) {
        for (let by = 48; by < zone.height - 48; by += step) {
          const onClosed = (!nb.north && by < m - 16) || (!nb.south && by > zone.height - m + 16) ||
                           (!nb.west && bx < m - 16) || (!nb.east && bx > zone.width - m + 16);
          if (!onClosed) continue;
          const x = bx + (rand() - 0.5) * 40;
          const y = by + (rand() - 0.5) * 40;
          if (terrain.isWater(x, y)) continue;
          props.push({ x, y, kind: borderKind(), hp: 999999, maxHp: 999999, border: true });
        }
      }
    }
    if (!zone.isCave) {
      const fc = ['#ff85b3', '#ffe169', '#8cd3ff', '#fff', '#ff9d5c'];
      for (let i = 0; i < 160; i++) {
        const x = minX + rand() * Math.max(100, maxX - minX);
        const y = minY + rand() * Math.max(100, maxY - minY);
        if (!terrain.isWater(x, y) && !terrain.isSkyVoid(x, y)) flowers.push({ x, y, c: fc[Math.floor(rand() * fc.length)] });
      }
    }
    zone.flowers = flowers;
    return props;
  }

  function getZoneTargetPop(zone) {
    if (!zone || !zone.creatures || !zone.creatures.length) return 0;
    const base = zone.targetPop
      ? zone.targetPop
      : (zone.isCave ? 10 : Math.min(62, Math.max(28, Math.round((zone.width * zone.height) / 820000))));
    if (zone.safeZone || zone.id === 'camp') return 0;
    return Math.max(4, Math.min(95, Math.round(base * getWorldRates().dinoCount)));
  }

  function isInSafeEntryBuffer(zone, x, y) {
    const BUF = 450;
    if (zone.portals && zone.portals.some(pt => Math.hypot(pt.x - x, pt.y - y) < BUF)) return true;
    const nb = zone.neighbors || {};
    if (nb.north && y < BUF && Math.abs(x - zone.width / 2) < 900) return true;
    if (nb.south && y > zone.height - BUF && Math.abs(x - zone.width / 2) < 900) return true;
    if (nb.west && x < BUF && Math.abs(y - zone.height / 2) < 900) return true;
    if (nb.east && x > zone.width - BUF && Math.abs(y - zone.height / 2) < 900) return true;
    return false;
  }

  function spawnEntitiesForZone(zone, maxSpawnOverride, spawnOpts) {
    spawnOpts = spawnOpts || {};
    const ents = [], eggs = [];
    if (!zone.creatures || !zone.creatures.length) return { ents, eggs };
    const ev = window.KNG.MP.getActiveEvent();
    const terrain = state.terrain || window.KNG.Render.buildZoneTerrain(zone);
    const sm = getMargin(zone) + 60;
    const wMin = zone.wildLvMin || 5;
    const wCap = getWorldSettings().wildMaxLevel;
    const zMax = zone.wildLvMax || 80;
    const wMax = wCap <= 500
      ? Math.min(wCap, zMax)
      : Math.min(wCap, Math.round(zMax * (wCap / 500)));
    const isBloodMoon = !!(state.worldEvent && state.worldEvent.type === 'blood_moon');
    const targetTotal = maxSpawnOverride !== undefined ? maxSpawnOverride : getZoneTargetPop(zone);
    const baseMaxSpecials = zone.scaleClass === 'grand' ? 3 : zone.isCave ? 1 : 2;
    const maxSpecials = maxSpawnOverride !== undefined
      ? (isBloodMoon ? Math.max(1, targetTotal) : 0)
      : (isBloodMoon ? baseMaxSpecials * 2 : baseMaxSpecials);
    let specialsSpawned = 0;

    // Seed Apex positions from any existing alive entities (for off-screen respawns)
    const apexPositions = [];
    (spawnOpts.existingEntities || []).forEach(e => {
      if (!e.dead && (e.spec.sizeTier || 2) >= 3 && (e.spec.diet === 'carn' || e.spec.diet === 'mecha')) {
        apexPositions.push({ x: e.x, y: e.y });
      }
    });

    const specList = zone.creatures.map(id => window.KNG.CREATURE_MAP[id]).filter(Boolean);
    const tier1Pool = specList.filter(s => (s.sizeTier || 1) <= 1 || s.diet === 'passive');
    const tier2Pool = specList.filter(s => (s.sizeTier || 2) === 2 && s.diet !== 'passive');
    const tier3Pool = specList.filter(s => (s.sizeTier || 2) >= 3 && (s.diet === 'carn' || s.diet === 'mecha' || s.diet === 'herb'));
    const pickFrom = (arr) => arr.length ? arr[Math.floor(Math.random() * arr.length)] : specList[Math.floor(Math.random() * specList.length)];

    const pickEcoPos = (spec, tierClass, requireHigh) => {
      const pureAqua = isPureAquaticSpecies(spec);
      const wantWater = pureAqua || spec.habitat === 'water' || spec.id === 'spinosaurus';
      const isAggro = spec.diet === 'carn' || spec.diet === 'mecha';
      const isApex = (spec.sizeTier || 2) >= 3 && isAggro;
      const minP = spawnOpts.minDistFromPlayer || 0;
      for (let attempt = 0; attempt < 64; attempt++) {
        const x = sm + Math.random() * Math.max(100, zone.width - sm * 2);
        const y = sm + Math.random() * Math.max(100, zone.height - sm * 2);
        if (minP > 0 && Math.hypot(x - state.player.x, y - state.player.y) < minP) continue;
        if ((isAggro || isApex || tierClass === 'special') && isInSafeEntryBuffer(zone, x, y)) continue;
        const wDepth = terrain.getWaterDepth ? terrain.getWaterDepth(x, y) : (terrain.isWater(x, y) ? 2 : 0);
        const inW = wDepth >= 1;
        const el = terrain.getElev(x, y);
        if (pureAqua) {
          const minD = terrain.hasDeepWaterTiles ? 2 : 1;
          if (zone.isSky || zone.isLava || wDepth < minD) continue;
        } else if (wantWater && !zone.isSky && !inW) continue;
        if (!wantWater && spec.habitat === 'land' && (inW || terrain.isSkyVoid(x, y))) continue;
        if (requireHigh && attempt < 28 && el < 1 && !pureAqua) continue;
        if (tierClass === 't1' && attempt < 20 && el > 0 && spec.habitat === 'land') continue;
        if (isApex && apexPositions.some(ap => Math.hypot(ap.x - x, ap.y - y) < 1100)) continue;
        if (isApex) apexPositions.push({ x, y });
        return { x, y, el };
      }
      if (pureAqua) {
        if (terrain.findNearestDeepWater) {
          const dw = terrain.findNearestDeepWater(zone.width / 2, zone.height / 2, Math.max(zone.width, zone.height));
          if (dw) return { x: dw.x, y: dw.y, el: 0 };
        }
        return null; // NEVER spawn Pure Aquatic on dry land!
      }
      return {
        x: Math.max(sm, Math.min(zone.width - sm, zone.width / 2 + (Math.random() - 0.5) * 600)),
        y: Math.max(sm, Math.min(zone.height - sm, zone.height / 2 + (Math.random() - 0.5) * 600)),
        el: 0
      };
    };

    const spawnOne = (spec, x, y, el, forceBaby, forceSpecial, idxTag, parentId) => {
      const distRatio = Math.min(1, Math.hypot(x - zone.width / 2, y - zone.height / 2) / (Math.max(zone.width, zone.height) * 0.45));
      const elevBoost = el >= 2 ? 0.25 : el === 1 ? 0.12 : 0;
      let lv = Math.round(wMin + (wMax - wMin) * Math.min(1, Math.random() * 0.52 + distRatio * 0.23 + elevBoost));
      const isBaby = forceBaby !== undefined ? forceBaby : false;
      let isElite = false, element = null;
      const rollSpecial = forceSpecial || (isBloodMoon && !isBaby && Math.random() < 0.22);
      if (rollSpecial && specialsSpawned < maxSpecials) {
        specialsSpawned++;
        if (Math.random() < 0.45) isElite = true;
        else {
          const ek = Object.keys(window.KNG.ELEMENTS);
          element = (zone.elementBias && Math.random() < 0.7) ? zone.elementBias : ek[Math.floor(Math.random() * ek.length)];
          if (wMax >= 180) lv = Math.round(300 + Math.random() * 60);
        }
      }
      if (wMax <= 40) lv = Math.min(lv, Math.round(wMax * 1.25));
      const lowAtkCurve = (!spec.isBoss && lv <= 80) ? (lv <= 25 ? (0.68 + 0.008 * lv) : (0.88 + ((lv - 25) / 55) * 0.12)) : 1.0;
      const elemMult = element ? 1.5 : 1.0;
      const eliteMult = isElite ? 2.5 : 1.0;
      const tierLvScaleMap = { 1: 0.85, 2: 1.00, 3: 1.12, 4: 1.22 };
      const tierLvScale = tierLvScaleMap[Math.max(1, Math.min(4, spec.sizeTier || 2))] || 1.0;
      const baseMult = (1 + (lv - 1) * 0.045 * tierLvScale) * elemMult * eliteMult * (isBaby ? 0.65 : 1.0);
      const maxHp = Math.max(30, Math.round(spec.hp * baseMult));
      const maxTorpor = (typeof window.KNG.getCreatureMaxTorpor === 'function')
        ? window.KNG.getCreatureMaxTorpor(spec, lv)
        : (100 + Math.round(lv * 1.2));
      const gender = window.KNG.rollGender ? window.KNG.rollGender(spec) : 'male';
      const ent = {
        id: 'ent_' + idxTag + '_' + Math.floor(Math.random() * 99999), spec, creatureId: spec.id,
        name: (isElite ? '★ ' : '') + (element ? window.KNG.ELEMENTS[element].name + ' ' : '') + spec.name,
        habitat: spec.habitat, mecha: !!spec.mecha, element, isBaby, parentId: isBaby ? (parentId || null) : null, isElite, gender, mateBoost: false,
        temperament: isElite ? 'apex_relentless' : (window.KNG.getTemperament ? window.KNG.getTemperament(spec) : 'predator_smart'),
        lv, hp: maxHp, maxHp, maxTorpor, atk: Math.round(spec.atk * baseMult * lowAtkCurve), spd: spec.spd,
        x, y, prevX: x, prevY: y, faceX: 1, dir: 'right', seed: Math.random() * 6, scale: isBaby ? 0.72 : (isElite ? 1.35 : 1.0),
        torpor: 0, emp: 0, sleeping: false, hackable: false, tameProg: 0, tameEff: 100,
        hitFlash: 0, lungeT: 0, lungeAng: 0, roarT: 0, eatT: 0, intimidated: 0, statusEffects: {},
        damageContributors: {}, provoked: 0, fleeTimer: 0,
        poisonTimer: 0, slowTimer: 0, trapped: 0, atkCd: 0, wanderT: Math.random() * 2, wx: 0, wy: 0, dead: false
      };
      ents.push(ent);
      updateBestiary(spec.id, 'seen', element);
      if (spec.method === 'egg' && !isBaby && eggs.length < 4 && Math.random() < 0.45) {
        eggs.push({
          zoneId: zone.id, creatureId: spec.id, eggLevel: lv, element,
          inheritedStats: { hp: maxHp, atk: ent.atk, spd: ent.spd },
          x: x + 28, y: y + 18, color: spec.accent
        });
      }
      return ent;
    };

    // Ecological Pyramid Budget: ~50% T1 Herds, ~34% T2 Pairs/Solo, ~12% T3 Apex Solo (1100px spacing), ~4% Special Rare (x2 during Blood Moon)
    const specialRatio = isBloodMoon ? 0.08 : 0.04;
    const nSpecial = maxSpecials > 0 ? Math.min(maxSpecials, Math.max(1, Math.round(targetTotal * specialRatio))) : 0;
    const nApex = tier3Pool.length ? Math.round(targetTotal * 0.12) : 0;
    const nT2 = tier2Pool.length ? Math.round(targetTotal * 0.34) : 0;
    let count = 0;

    // 1. Specials (1-3 capped, on highlands/deep core)
    for (let i = 0; i < nSpecial && count < targetTotal; i++) {
      const spec = pickFrom(tier3Pool.length ? tier3Pool : tier2Pool.length ? tier2Pool : specList);
      const pos = pickEcoPos(spec, 'special', true);
      if (!pos) continue;
      spawnOne(spec, pos.x, pos.y, pos.el, false, true, count++);
    }
    // 2. Apex Tier 3 (solo, rarely pair 15%, >= 1100px apart!)
    for (let i = 0; i < nApex && count < targetTotal; i++) {
      const spec = pickFrom(tier3Pool);
      const pos = pickEcoPos(spec, 'apex', true);
      if (!pos) continue;
      spawnOne(spec, pos.x, pos.y, pos.el, false, false, count++);
    }
    // 3. Tier 2 Mid-tier (solo or Male+Female pair w/ Mate Boost)
    let safetyT2 = 0;
    while (count < Math.min(targetTotal, nSpecial + nApex + nT2) && safetyT2++ < 80) {
      const spec = pickFrom(tier2Pool);
      const pos = pickEcoPos(spec, 't2', Math.random() < 0.55);
      if (!pos) continue;
      const pair = Math.random() < 0.45 && count + 2 <= targetTotal;
      spawnOne(spec, pos.x, pos.y, pos.el, false, false, count++);
      if (pair) {
        const px = Math.max(sm, Math.min(zone.width - sm, pos.x + (Math.random() - 0.5) * 140));
        const py = Math.max(sm, Math.min(zone.height - sm, pos.y + (Math.random() - 0.5) * 140));
        if (!isPureAquaticSpecies(spec) || isDeepWaterAt(zone, px, py)) {
          spawnOne(spec, px, py, pos.el, false, false, count++);
        }
      }
    }
    // 4. Tier 1 Peaceful & Small Herbivores (~50% remaining, herds of 2-4 w/ 15% baby chance, lowlands)
    let safetyT1 = 0;
    while (count < targetTotal && safetyT1++ < 120) {
      const spec = pickFrom(tier1Pool);
      const pos = pickEcoPos(spec, 't1', false);
      if (!pos) continue;
      const herdSize = zone.isCave ? 1 : Math.min(targetTotal - count, 2 + Math.floor(Math.random() * 3));
      let leadParentId = null;
      for (let k = 0; k < herdSize; k++) {
        const hx = Math.max(sm, Math.min(zone.width - sm, pos.x + (Math.random() - 0.5) * 160));
        const hy = Math.max(sm, Math.min(zone.height - sm, pos.y + (Math.random() - 0.5) * 160));
        const makeBaby = herdSize > 1 && k === herdSize - 1 && Math.random() < 0.15;
        if (isPureAquaticSpecies(spec) && !isDeepWaterAt(zone, hx, hy)) {
          const spawned = spawnOne(spec, pos.x, pos.y, pos.el, makeBaby, false, count++, makeBaby ? leadParentId : null);
          if (!makeBaby && !leadParentId && spawned) leadParentId = spawned.id;
        } else {
          const spawned = spawnOne(spec, hx, hy, pos.el, makeBaby, false, count++, makeBaby ? leadParentId : null);
          if (!makeBaby && !leadParentId && spawned) leadParentId = spawned.id;
        }
      }
    }
    // v2.6.0: Sinh thêm 2-3 Ổ Trứng hoang dã cho loài egg_steal (Drake / Wyvern / Deinonychus / Phoenix)
    const eggStealIds = (zone.creatures || []).filter(cid => {
      const spC = window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[cid];
      return spC && window.KNG.Taming && window.KNG.Taming.getTameMethod && window.KNG.Taming.getTameMethod(spC).id === 'egg_steal';
    });
    if (eggStealIds.length > 0 && !zone.isCave) {
      const nestTarget = Math.min(3, Math.max(2, eggStealIds.length));
      for (let ni = 0; ni < nestTarget; ni++) {
        const cid = eggStealIds[ni % eggStealIds.length];
        const spC = window.KNG.CREATURE_MAP[cid];
        if (!spC) continue;
        const parent = ents.find(o => o && o.creatureId === cid && !o.isBaby);
        let nx, ny, nLv, nEl = null, nInh = null;
        if (parent) {
          nx = Math.max(sm, Math.min(zone.width - sm, parent.x + (Math.random() - 0.5) * 140));
          ny = Math.max(sm, Math.min(zone.height - sm, parent.y + (Math.random() - 0.5) * 140));
          nLv = parent.lv; nEl = parent.element || null; nInh = { hp: parent.maxHp, atk: parent.atk, spd: parent.spd };
        } else {
          const pPos = pickEcoPos(spC, 't2', true);
          if (!pPos) continue;
          nx = pPos.x; ny = pPos.y;
          nLv = Math.round(wMin + (wMax - wMin) * (0.4 + Math.random() * 0.45));
        }
        eggs.push({
          zoneId: zone.id, creatureId: cid, isWildNest: true, fertilized: true,
          eggLevel: nLv, element: nEl, inheritedStats: nInh,
          x: Math.round(nx), y: Math.round(ny), color: spC.accent || '#ffe4a8',
          itemId: spC.sizeTier >= 3 ? 'egg_special' : 'egg_med'
        });
      }
    }
    return { ents, eggs };
  }

  function enterZone(zoneId, tx, ty, opts) {
    const zone = window.KNG.ZONES[zoneId]; if (!zone) return;
    const ezOpts = opts || {};
    const prevX = state.player.x, prevY = state.player.y;
    const wasMounted = !!state.mounted;
    const prevMountUid = state.activePet ? state.activePet.uid : null;
    const ov = document.getElementById('fade-overlay');
    document.getElementById('fade-zone-title').textContent = zone.name;
    ov.classList.add('active');
    setTimeout(() => {
      const prevZoneId = state.zoneId;
      // 1. Save outgoing zone's wild entities & eggs persistently (never wipe!)
      if (!state.worldZonesState) state.worldZonesState = {};
      if (prevZoneId && state.entities && state.zoneInitialized) {
        state.worldZonesState[prevZoneId] = {
          entities: state.entities.filter(e => !e.dead),
          eggs: (state.eggs || []).slice(),
          savedAt: Date.now()
        };
      }

      state.zoneId = zoneId;
      if (!state.v220Stats) state.v220Stats = { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 };
      if (!Array.isArray(state.v220Stats.visitedZones)) state.v220Stats.visitedZones = [];
      if (!state.v220Stats.visitedZones.includes(zoneId)) state.v220Stats.visitedZones.push(zoneId);
      if (window.KNG.Audio) window.KNG.Audio.setAmbience(zoneId, false);
      state.terrain = window.KNG.Render.buildZoneTerrain(zone);
      state.props = buildPropsForZone(zone);
      if (window.KNG.WorldCraftingBalance && typeof window.KNG.WorldCraftingBalance.generateBalancedProps === 'function') {
        state.props = window.KNG.WorldCraftingBalance.generateBalancedProps(zone, state.terrain);
      }
      if (window.KNG.FramePacingOptimizer && typeof window.KNG.FramePacingOptimizer.prewarmZoneAssets === 'function') {
        window.KNG.FramePacingOptimizer.prewarmZoneAssets(state);
      }
      const spPos = findSafeArrivalPos(zone, tx !== undefined ? tx : (zone.spawnX || zone.width / 2), ty !== undefined ? ty : (zone.spawnY || zone.height / 2), state.props, state.terrain, ezOpts);
      state.player.x = spPos.x;
      state.player.y = spPos.y;
      state.camX = state.player.x; state.camY = state.player.y;
      if (window.KNG.PixelFxVFX) {
        window.KNG.PixelFxVFX.clear();
        window.KNG.PixelFxVFX.spawn('respawn-beam', spPos.x, spPos.y, { scale: 1.0, palette: 'aether' });
      }
      clampCamera(zone);

      // 2. Restore target zone's cached wild entities & eggs (with elapsed-time catch-up & gradual refill!)
      const cached = state.worldZonesState[zoneId];
      if (cached) {
        const elapsedSec = Math.max(0, (Date.now() - (cached.savedAt || Date.now())) / 1000);
        const restored = (cached.entities || []).filter(e => !e.dead);
        restored.forEach(e => {
          if (e.torpor > 0) {
            if (_arkWS && _arkWS.tickSleepingTorpor) _arkWS.tickSleepingTorpor(e, elapsedSec);
            else {
              e.torpor = Math.max(0, e.torpor - elapsedSec * 1.2 * getWorldRates().torporDrain);
              if (e.torpor <= 0) e.sleeping = false;
            }
          }
          if (e.emp > 0) {
            e.emp = Math.max(0, e.emp - elapsedSec * 3.5);
            if (e.emp <= 0) e.hackable = false;
          }
          if (e.poisonTimer > 0) e.poisonTimer = Math.max(0, e.poisonTimer - elapsedSec);
          if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - elapsedSec);
          if (e.trapped > 0) e.trapped = Math.max(0, e.trapped - elapsedSec);
          if (e.provoked > 0) e.provoked = Math.max(0, e.provoked - elapsedSec);
          if (e.fleeTimer > 0) e.fleeTimer = Math.max(0, e.fleeTimer - elapsedSec);
        });
        state.entities = restored;
        state.eggs = (cached.eggs || []).slice();
        if (zone.creatures && zone.creatures.length) {
          const cap = getZoneTargetPop(zone);
          const minCount = Math.round(cap * 0.72);
          if (state.entities.length < minCount) {
            const refill = Math.min(6, cap - state.entities.length);
            const sp = spawnEntitiesForZone(zone, refill, { minDistFromPlayer: 900, existingEntities: state.entities });
            state.entities.push(...sp.ents);
            const eggSlots = Math.max(0, 4 - state.eggs.length);
            if (eggSlots > 0) state.eggs.push(...sp.eggs.slice(0, eggSlots));
          }
        }
      } else {
        const sp = spawnEntitiesForZone(zone);
        state.entities = sp.ents;
        state.eggs = sp.eggs;
        state.worldZonesState[zoneId] = { entities: state.entities, eggs: state.eggs, savedAt: Date.now() };
      }
      state.zoneInitialized = true;
      // Spawn immortal, immovable, relocatable DPS Training Dummy in Hunter's Camp
      if (zoneId === 'camp') {
        const dp = (state.dummyPos && typeof state.dummyPos.x === 'number') ? state.dummyPos : { x: 1400, y: 1650 };
        const exDum = state.entities.find(e => e.isDummy);
        if (!exDum) {
          state.entities.push({
            id: 'training_dummy', creatureId: 'dummy', name: 'Bù Nhìn Tập Luyện',
            isDummy: true, immovable: true, habitat: 'land', lv: 1, hp: 999999, maxHp: 999999, atk: 0, spd: 0,
            x: dp.x, y: dp.y, scale: 1, dead: false, dmgLog: [], liveDps: 0,
            spec: { id: 'dummy', name: 'Bù Nhìn Tập Luyện', sizeTier: 2, diet: 'passive', habitat: 'land', drops: {}, exp: 0 }
          });
        } else {
          exDum.immovable = true; exDum.x = dp.x; exDum.y = dp.y;
        }
      }
      if (state.worldEvent && state.worldEvent.type === 'aether_meteor' && state.worldEvent.zoneId === zoneId) {
        spawnMeteorNodes(state.worldEvent);
      }
      if (state.worldEvent && state.worldEvent.type === 'alpha_pack' && state.worldEvent.zoneId === zoneId) {
        spawnAlphaPackEntities(state.worldEvent);
      }
      if (state.worldEvent && state.worldEvent.type === 'supply_surge' && state.worldEvent.zoneId === zoneId && (!state.supplyDrop || state.supplyDrop.opened)) {
        if ((state.worldEvent.remainingDrops || 0) > 0) {
          spawnSupplyDrop(3);
          state.worldEvent.remainingDrops -= 1;
        }
      }

      state.projectiles = []; state.fx = []; state.floaters = []; state.turrets = []; state.particles = []; state.lightningWarnings = [];
      state.activeBoss = null; state.bossDelayHp = 0; state.pinnedTarget = null;
      state.diving = false; state.sitting = false; state.grabbedEntity = null; state.qAiming = null; closeRadialWheel();
      state.tpPassThroughTimer = Math.max(state.tpPassThroughTimer || 0, 1.6);
      state._stuckTimer = 0;
      state.weather = zone.weatherBias === 'storm' ? 'storm' : zone.weatherBias === 'rain' ? 'rain' : 'clear';

      // 3. ARK Pet Transition Rules (3 contexts: isRespawn / isTeleport / isEdge|isPortal)
      const isRespawn = !!ezOpts.isRespawn;
      const isTeleport = !!ezOpts.isTeleport;
      const followRadius = isTeleport ? 240 : 420;
      if (isRespawn) {
        state.mounted = false;
        state.flying = false;
        if (wasMounted && prevMountUid) {
          const rm = (state.pets || []).find(pt => pt && pt.uid === prevMountUid);
          if (rm) {
            rm.zoneId = prevZoneId || rm.zoneId;
            rm.x = Math.round(prevX);
            rm.y = Math.round(prevY);
            rm.anchorX = rm.x;
            rm.anchorY = rm.y;
          }
        }
      } else {
        (state.pets || []).forEach(pet => {
          const spPet = window.KNG.CREATURE_MAP[pet.creatureId];
          const pureAq = isPureAquaticSpecies(spPet || pet);
          if (wasMounted && prevMountUid && pet.uid === prevMountUid) {
            if (pureAq && !isDeepWaterAt(zone, state.player.x, state.player.y)) {
              state.mounted = false;
              pet.zoneId = null;
              toast(`⚠ ${pet.name} là thủy sinh thuần túy — đã tự thu vào Cryopod khi lên bờ!`, 'info');
            } else {
              pet.zoneId = zoneId; pet.x = state.player.x; pet.y = state.player.y;
            }
          } else if (prevZoneId && pet.zoneId === prevZoneId && (pet.moveMode || 'follow') === 'follow') {
            const distFromPlayer = Math.hypot((pet.x || 0) - prevX, (pet.y || 0) - prevY);
            if (distFromPlayer > followRadius) return; // Stand far away -> stay in previous zone!
            if (pureAq && !isDeepWaterAt(zone, state.player.x, state.player.y)) return;
            pet.zoneId = zoneId;
            pet.x = state.player.x + 36 + (Math.random() - 0.5) * 28;
            pet.y = state.player.y + 18 + (Math.random() - 0.5) * 28;
          }
          // Stay, Wander, Capsule (null), and pets in other zones remain completely untouched!
        });
      }
      state.chests = window.KNG.CHEST_SPAWNS.map((c, i) => Object.assign({}, c, { key: `${c.zoneId}_${i}`, opened: isChestOpened(`${c.zoneId}_${i}`) }));
      ensureLooseStonesInCurrentZone();
      updateHUD(); ov.classList.remove('active');
    }, 200);
  }

  const getWeapon = () => window.KNG.WEAPONS.find(w => w.id === state.player.weaponId) || window.KNG.WEAPONS[0];

  function syncWildTorporFlee(ent, sourceRef) {
    if (!getWorldSettings().wildFleeOnTorpor) {
      if (ent) ent.torporFleeing = false;
      return false;
    }
    if (!ent || ent.isBoss || ent.mecha || ent.isTamed || ent.isDummy || ent.dead) {
      if (ent) ent.torporFleeing = false;
      return false;
    }
    if (ent.sleeping || ent.hackable) {
      ent.torporFleeing = false;
      return false;
    }
    const torporRatio = (ent.torpor || 0) / Math.max(1, ent.maxTorpor || 100);
    if (torporRatio >= 0.75) {
      if (!ent.torporFleeing) {
        ent.torporFleeing = true;
        floater(ent.x, ent.y - 48, '💫 Sắp xỉu — Bỏ chạy!', '#ffe28a');
      }
      ent.aiTarget = null;
      ent.provoked = 0;
      ent.chargeState = null;
      if (sourceRef && typeof sourceRef.x === 'number' && typeof sourceRef.y === 'number') {
        ent._torporFleeFrom = { x: sourceRef.x, y: sourceRef.y, at: state.time };
      }
      return true;
    }
    if (ent.torporFleeing && torporRatio < 0.60) {
      ent.torporFleeing = false;
    }
    return !!ent.torporFleeing;
  }

  function damageEntity(ent, rawDmg, opts) {
    opts = opts || {};
    if (ent.dead) return;
    // Immortal Camp Training Dummy: records hit + DoT and computes live 4s rolling DPS
    if (ent.isDummy) {
      const hitDmg = Math.max(1, Math.round(rawDmg));
      ent.hitFlash = 0.14;
      ent.dmgLog = (ent.dmgLog || []).filter(h => state.time - h.t <= 4.0);
      ent.dmgLog.push({ t: state.time, dmg: hitDmg, isDot: !!opts.isDot });
      const sum = ent.dmgLog.reduce((s, h) => s + h.dmg, 0);
      const span = Math.max(1.0, state.time - ent.dmgLog[0].t);
      ent.liveDps = Math.round(sum / span);
      ent.hp = ent.maxHp;
      state.lastHitEntity = ent;
      floater(ent.x + (Math.random() - 0.5) * 18, ent.y - 42, `${opts.isDot ? '🔥' : '💥'} ${hitDmg} | DPS: ${ent.liveDps}`, opts.color || (opts.isDot ? '#ff9e42' : '#ffe066'));
      if (window.KNG.Audio && !opts.isDot) window.KNG.Audio.play('hit');
      return;
    }
    if (state.gmOneHit && (!opts.attackerId || opts.attackerId === 'player' || (state.activePet && opts.attackerId === state.activePet.uid))) {
      rawDmg = ent.maxHp + 99999;
    }
    if (state.gmOneTorpor && (!opts.attackerId || opts.attackerId === 'player')) {
      if (ent.mecha) opts.emp = 999;
      else opts.torpor = (ent.maxTorpor || 100) + 999;
    }
    const rawAid = opts.attackerId || 'player';
    let atkKind = 'player', atkRef = state.player, atkKey = 'player';
    if (rawAid !== 'player' && rawAid !== 'env') {
      const petAtk = (state.pets || []).find(pt => pt.uid === rawAid);
      if (petAtk) { atkKind = 'pet'; atkRef = petAtk; atkKey = petAtk.uid; }
      else {
        const wildAtk = (state.entities || []).find(o => o.id === rawAid);
        if (wildAtk) { atkKind = 'wild'; atkRef = wildAtk; atkKey = wildAtk.id; }
      }
    }
    if ((atkKind === 'player' || atkKind === 'pet') && !ent.sleeping && !ent.hackable) {
      state.lastHitEntity = ent;
    }
    if (ent.sleeping) ent.tameEff = Math.max(20, (ent.tameEff || 100) - 18);
    let dmg = Math.max(1, Math.round(rawDmg));
    if (atkKind === 'player') {
      dmg = Math.max(1, Math.round(dmg * getWorldRates().playerDmg));
    } else if (atkKind === 'pet') {
      dmg = Math.max(1, Math.round(dmg * getWorldRates().tamedDmg));
    }
    if (opts.armorPierce) {
      dmg = Math.round(dmg * (ent.spec.domeShield || ent.mecha ? 1.25 : 1.0));
    } else {
      if (ent.spec.domeShield && !ent.hackable) dmg = Math.max(1, Math.round(dmg * 0.65));
      if (ent.mateBoost) dmg = Math.max(1, Math.round(dmg * 0.85));
    }
    if (ent.statusEffects && ent.statusEffects.acid) dmg = Math.round(dmg * 1.4); // 40% armor shred
    if (ent.intimidated > 0) dmg = Math.round(dmg * 1.15);
    if (window.KNG.ArkCreatureSkillsV222) dmg = Math.round(dmg * window.KNG.ArkCreatureSkillsV222.getEnemyDamageTakenMult(ent));
    if (opts.crit) dmg = Math.round(dmg * 1.9);
    ent.hp -= dmg;
    ent.hitFlash = 0.1;
    ent.lastDamagedAt = state.time;
    if (window.KNG.PixelFxVFX) {
      const pfxD = window.KNG.PixelFxVFX;
      if (opts.crit) {
        pfxD.spawn('critical-hit', ent.x, ent.y - 12, { scale: 0.95, palette: opts.elem || 'gold', state, hitStop: 0.04, shake: 0.14 });
      } else {
        pfxD.spawn('hit-flash', ent.x, ent.y - 12, { scale: 0.65, palette: ent.mecha ? 'aether' : (opts.elem || 'default') });
      }
    }
    spawnParticles(ent.x, ent.y - 10, 'dot', ent.mecha ? 5 : 4, ent.mecha ? '#2ae8ff' : '#e83845');
    if (dmg > 0) {
      if (!ent.damageContributors) ent.damageContributors = {};
      ent.damageContributors[atkKey] = true;
      if (state.mounted && state.activePet && atkKind === 'player') {
        ent.damageContributors[state.activePet.uid] = true;
      }
      if (_p2 && _p2.CreatureCombatAIFixer && ent.hp > 0 && !ent.sleeping && !ent.hackable) {
        _p2.CreatureCombatAIFixer.onCreatureDamaged(ent, atkRef);
        if (ent.aiState === 'chase_attack') {
          ent.aiTarget = { ref: atkRef, kind: atkKind };
        }
      }
      if (rawAid !== 'env') {
        if (!ent.threatMap) ent.threatMap = {};
        const prevTh = ent.threatMap[atkKey];
        ent.threatMap[atkKey] = {
          ref: atkRef, kind: atkKind, key: atkKey,
          expiresAt: state.time + 9.5,
          dmg: (prevTh ? prevTh.dmg : 0) + dmg,
          lastAt: state.time
        };
        ent.lastAttacker = { ref: atkRef, kind: atkKind, key: atkKey, at: state.time };
        ent.aiScanCd = 0; // Immediate retaliation check!
      }
    }
    floater(ent.x, ent.y - 30, (opts.crit ? 'CRIT ' : '') + '-' + dmg, opts.color || (opts.crit ? '#ffe14a' : '#fff'));

    if (opts.torpor && !ent.mecha) {
      const mT = ent.maxTorpor || 100;
      ent.torpor = Math.min(mT, (ent.torpor || 0) + opts.torpor);
      ent.lastTorporAt = state.time;
      if (ent.torpor >= mT && !ent.sleeping) {
        ent.sleeping = true;
        ent.torporFleeing = false;
        // ARK KO-before-kill: tranq shot that triggers KO never accidentally kills the target!
        if (!ent.isBoss && ent.hp <= 0) ent.hp = Math.max(1, Math.round(ent.maxHp * 0.05));
        if (_arkWS && _arkWS.getTorporWakeupSeconds) ent.wakeupSec = _arkWS.getTorporWakeupSeconds(ent);
        clearSleepCombatState(ent);
        dropTargetsOnEntity(ent);
        floater(ent.x, ent.y - 46, '💤 ĐÃ NGỦ (E: Túi thú)!', '#d48aff');
      } else {
        let srcRef = state.player;
        if (opts.attackerId && opts.attackerId !== 'player') {
          const aPet = (state.pets || []).find(x => x.uid === opts.attackerId);
          if (aPet) srcRef = aPet;
        }
        syncWildTorporFlee(ent, srcRef);
      }
    }
    if (opts.emp && ent.mecha) {
      ent.emp = Math.min(100, (ent.emp || 0) + opts.emp);
      if (ent.emp >= 100 && !ent.hackable) {
        ent.hackable = true;
        if (!ent.isBoss && ent.hp <= 0) ent.hp = Math.max(1, Math.round(ent.maxHp * 0.05));
        clearSleepCombatState(ent);
        dropTargetsOnEntity(ent);
        floater(ent.x, ent.y - 46, '⚡ TÊ LIỆT (E: Giải mã)!', '#2ae8ff');
      }
    }
    if (opts.elem === 'poison') { ent.poisonTimer = 4; applyStatus(ent, 'poison', 1, opts.attackerId); }
    if (opts.elem === 'ice') { ent.slowTimer = 3.5; applyStatus(ent, 'frost', 1, opts.attackerId); }
    if (opts.elem === 'fire') applyStatus(ent, 'burn', 1, opts.attackerId);
    if (opts.elem === 'lightning') applyStatus(ent, 'shock', 1, opts.attackerId);
    if (opts.elem === 'acid') applyStatus(ent, 'acid', 1, opts.attackerId);
    if (opts.bleed) applyStatus(ent, 'bleed', 1, opts.attackerId);

    // v2.6.0: Đánh khuất phục (combat_respect: griffin, kirin, cerberus, roc) ở <=30% HP
    const _tmHit = (window.KNG.Taming && window.KNG.Taming.getTameMethod && ent.spec) ? window.KNG.Taming.getTameMethod(ent.spec) : null;
    if (_tmHit && _tmHit.id === 'combat_respect' && !ent.isBoss && !ent.isElite && !ent.isBaby &&
        !ent.sleeping && !ent.hackable && !ent.submitting &&
        state.time >= (ent._submitCooldownUntil || 0) &&
        ent.hp <= ent.maxHp * 0.30) {
      if (ent.hp <= 0 && dmg < ent.maxHp * 0.85) ent.hp = Math.max(1, Math.round(ent.maxHp * 0.12));
      if (ent.hp > 0) {
        ent.submitting = true;
        ent.submitTimer = 25.0;
        clearSleepCombatState(ent);
        dropTargetsOnEntity(ent);
        floater(ent.x, ent.y - 48, '👑 ĐANG PHỤC TÙNG (25s • E: Cho ăn)!', '#fde047');
        toast(`👑 ${ent.name} đã khuất phục! Đàn thú tự ngừng đánh — lại gần bấm E cho ăn hoặc dùng Viên Nang Thu Thú!`, 'good');
        return;
      }
    }

    // Hit-Reaction AI by temperament (skips provoke while torporFleeing >= 75%)
    if (ent.hp > 0 && !ent.sleeping && !ent.hackable && !ent.submitting && !ent.torporFleeing) {
      const temp = ent.temperament || (window.KNG.getTemperament ? window.KNG.getTemperament(ent.spec) : 'predator_smart');
      if (ent.isBaby || temp === 'passive_flee') {
        if (!ent.fleeTimer || ent.fleeTimer <= 0) floater(ent.x, ent.y - 46, '! Hoảng sợ!', '#ffe28a');
        ent.fleeTimer = 6;
      } else if (temp === 'defensive_herd') {
        ent.provoked = 16;
        state.entities.forEach(o => {
          if (!o.dead && o !== ent && o.creatureId === ent.creatureId && !o.isBaby && !o.torporFleeing && Math.hypot(o.x - ent.x, o.y - ent.y) <= 400) {
            if (!o.provoked || o.provoked <= 0) floater(o.x, o.y - 44, '📢 Gọi bầy!', '#ff9a36');
            o.provoked = 16;
          }
        });
      } else if (temp === 'predator_smart') {
        ent.provoked = 14;
        const lowHp = (ent.hp / ent.maxHp) < 0.15;
        if (lowHp) {
          if (!ent.fleeTimer || ent.fleeTimer <= 0) floater(ent.x, ent.y - 46, '🏃 Bỏ chạy!', '#ffe28a');
          ent.fleeTimer = 5;
        }
      } else if (temp === 'apex_relentless') {
        ent.provoked = 20;
      }
    }

    if (ent.hp <= 0) {
      ent.dead = true;
      ent.statusEffects = {};
      dropTargetsOnEntity(ent);
      if (state.grabbedEntity === ent) state.grabbedEntity = null;
      if (window.KNG.PixelFxVFX) {
        window.KNG.PixelFxVFX.spawn(ent.isBoss ? 'dark-explosion' : 'poof', ent.x, ent.y - 8, {
          scale: ent.isBoss ? 1.55 : 0.95,
          palette: ent.element || (ent.isBoss ? 'shadow' : 'default'),
          state: ent.isBoss ? state : null,
          hitStop: ent.isBoss ? 0.055 : 0,
          shake: ent.isBoss ? 0.35 : 0
        });
      }
      state.fx.push({ x: ent.x, y: ent.y, r: 44, color: ent.element ? window.KNG.ELEMENTS[ent.element].color : '#ffe169', life: 0.35, maxLife: 0.35 });
      const v250 = window.KNG.V250;
      const bossDiffCfg = (ent.isBoss && v250) ? v250.getBossDifficulty(ent.bossDifficulty) : null;
      const rawKillXp = (window.KNG.getCreatureKillXP)
        ? window.KNG.getCreatureKillXP(ent.spec, ent.lv, { isElite: !!ent.isElite, element: ent.element || null, isBaby: !!ent.isBaby })
        : (ent.isBoss ? ent.spec.exp : Math.round(ent.spec.exp * (1 + ent.lv * 0.14)));
      const expGain = Math.max(10, Math.round(rawKillXp * (bossDiffCfg ? bossDiffCfg.expMult : 1) * getWorldRates().exp));
      ent._v236KillXpGranted = true;
      grantExp(expGain, { source: 'combat', worldRateApplied: true, skipPet: true });
      // STRICT damageContributors check: only pets that dealt damage earn EXP!
      const contribs = ent.damageContributors || {};
      (state.pets || []).forEach(pet => {
        if (contribs[pet.uid]) {
          window.KNG.Taming.grantPetExp(pet, Math.round(expGain * 0.7), toast);
        }
      });
      const isBloodMoonActive = !!(state.worldEvent && state.worldEvent.type === 'blood_moon' && state.worldEvent.endsAt > state.time);
      const isSilverTideActive = !!(state.worldEvent && state.worldEvent.type === 'silver_tide' && state.worldEvent.endsAt > state.time);
      const isElemStormActive = !!(state.worldEvent && state.worldEvent.type === 'element_storm' && state.worldEvent.endsAt > state.time);
      const baseGoldGain = ent.isBoss
        ? ((v250 && v250.getBossGoldReward) ? v250.getBossGoldReward(ent.creatureId, ent.bossDifficulty) : 1500)
        : (12 + ent.lv * 3);
      const goldGain = Math.round(baseGoldGain * (isBloodMoonActive ? 2 : 1) * Math.max(0.5, getWorldRates().lootQuality));
      state.player.gold += goldGain;
      floater(ent.x, ent.y - 48, `+${expGain} EXP +${goldGain.toLocaleString('vi-VN')}G`, '#ffe666');
      const lootPet = (state.mounted && state.activePet && (atkKey === state.activePet.uid || atkKey === 'player'))
        ? state.activePet
        : (atkKind === 'pet' ? atkRef : null);
      // Organic drops stay inside a 2.5D Corpse to be harvested with tools or carnivore mounts!
      const applyBmBonus = (k, v) => {
        if (k === 'boss_tribute') return v;
        let mult = 1;
        if (isBloodMoonActive) mult *= 1.25;
        if (isSilverTideActive && SILVER_TIDE_DROPS.has(k)) mult *= 2;
        if (mult === 1) return v;
        const scaled = v * mult;
        return Math.floor(scaled) + (Math.random() < (scaled % 1) ? 1 : 0);
      };
      const wildPool = {};
      Object.entries(ent.spec.drops || {}).forEach(([k, v]) => {
        const dropQty = applyBmBonus(k, v);
        if (CORPSE_ORGANIC_DROPS.has(k)) wildPool[k] = (wildPool[k] || 0) + dropQty;
        else routeLoot(k, dropQty, lootPet, ent.x, ent.y, true);
      });
      if (!(ent.spec.drops && ent.spec.drops.acid_gland) && (ent.element === 'poison' || state.zoneId === 'swamp' || state.zoneId === 'cave_poison')) {
        const agRate = Math.min(1, (ent.element === 'poison' ? 0.55 : 0.35) * Math.max(0.5, getWorldRates().lootQuality));
        if (Math.random() < agRate) {
          routeLoot('acid_gland', applyBmBonus('acid_gland', ent.isElite ? 2 : 1), lootPet, ent.x, ent.y, true);
        }
      }
      if (!ent.mecha && (ent.isElite || ent.isBoss || (ent.spec.sizeTier || 1) >= 3) && !(ent.spec.drops && ent.spec.drops.prime_meat)) {
        wildPool.prime_meat = (wildPool.prime_meat || 0) + (ent.isBoss ? 5 : ent.isElite ? 3 : 1);
      }
      if (Object.keys(wildPool).length > 0 && !ent.isDummy) {
        spawnCorpse({
          zoneId: state.zoneId, x: ent.x, y: ent.y,
          creatureId: ent.creatureId, spec: ent.spec, name: ent.name, lv: ent.lv,
          dir: ent.dir || 'right', scale: ent.scale || 1, element: ent.element || null,
          isPetCorpse: false, harvestPool: wildPool, inv: {}
        });
      }
      if (ent.element) routeLoot('element_crystal', isElemStormActive ? 4 : 2, lootPet, ent.x, ent.y, true);
      else if (isElemStormActive && Math.random() < 0.35) routeLoot('element_crystal', 1, lootPet, ent.x, ent.y, true);
      if (ent.isBoss) {
        const dCfg = (window.KNG.V250 && window.KNG.V250.getBossDifficulty(ent.bossDifficulty)) || { id: 'beta', tier: 2, minRarIdx: 3, icon: '🟡', label: 'Trung Bình (Beta)' };
        const diffTier = dCfg.tier || 2;
        const charms = diffTier >= 3 ? 3 : diffTier === 2 ? 2 : 1;
        const extraPeers = ent.coopPeers || 0;
        const bonusCrystal = (diffTier >= 3 ? 10 : diffTier === 2 ? 6 : 3) + extraPeers * 2;
        const bonusCore = (diffTier >= 3 ? 5 : diffTier === 2 ? 3 : 1) + extraPeers;
        const bonusTrib = diffTier >= 3 ? 2 : (diffTier === 2 ? 1 : 0);
        addItem('protect_charm', charms);
        addItem('element_crystal', bonusCrystal);
        addItem('energy_core', bonusCore);
        if (bonusTrib > 0) addItem('boss_tribute', bonusTrib);
        // Thưởng trang bị theo bậc độ khó (Hiếm / Sử Thi / Truyền Thuyết)
        const bRar = rollRarity(dCfg.minRarIdx || 2);
        const rwList = (window.KNG.WEAPONS || []).filter(x => x && x.id !== 'fists');
        const rw = rwList[Math.floor(Math.random() * rwList.length)];
        let rwMsg = '';
        if (rw) {
          if (!state.ownedWeapons.includes(rw.id)) state.ownedWeapons.push(rw.id);
          const curIdx = (window.KNG.RARITIES || []).findIndex(r => r.id === state.weaponRarities[rw.id]);
          const newIdx = (window.KNG.RARITIES || []).findIndex(r => r.id === bRar.id);
          if (newIdx >= curIdx) state.weaponRarities[rw.id] = bRar.id;
          rwMsg = ` + ${rw.icon} ${rw.name} [${bRar.name}]`;
        }
        toast(`🏆 HẠ ${dCfg.icon} ${ent.name} [${dCfg.label}]! +${goldGain.toLocaleString('vi-VN')}G, +${charms} Bùa, +${bonusCrystal} TTNT, +${bonusCore} Lõi${rwMsg}`, 'good');
        logChat(`[Chiến công] Hạ gục Siêu Boss ${ent.name} [${dCfg.label}]! (+${goldGain.toLocaleString('vi-VN')}G)`, 'sys');
        state.player.score += diffTier >= 3 ? 3600 : diffTier === 2 ? 2200 : 1200;
        state.activeBoss = null;

        const vicRes = (window.KNG.V250 && window.KNG.V250.recordBossVictory)
          ? window.KNG.V250.recordBossVictory(state, ent.creatureId, dCfg.id)
          : { newlyUnlockedLabels: [], isFirstAlpha: false };
        if (!Array.isArray(state.player.defeatedBosses)) state.player.defeatedBosses = [];
        const bInfo = BOSS_TEK_MAP[ent.creatureId];
        const firstMainDefeat = !!(bInfo && !state.player.defeatedBosses.includes(ent.creatureId));
        if (firstMainDefeat) {
          state.player.defeatedBosses.push(ent.creatureId);
          if (diffTier >= 3 && !state.unlockedTech.includes(bInfo.tek)) state.unlockedTech.push(bInfo.tek);
        }
        if (firstMainDefeat || (vicRes.newlyUnlockedLabels && vicRes.newlyUnlockedLabels.length > 0) || vicRes.isFirstAlpha) {
          const newCap = getPlayerMaxLevel();
          state.camShake = 0.45;
          for (let f = 0; f < 4; f++) {
            const fxX = ent.x + (Math.random() - 0.5) * 140, fxY = ent.y + (Math.random() - 0.5) * 100;
            spawnParticles(fxX, fxY, 'dot', 14, f % 2 === 0 ? '#ffe052' : '#4df5ff');
            state.fx.push({ x: fxX, y: fxY, r: 95 + f * 32, color: f % 2 === 0 ? '#ffe052' : '#4df5ff', lineW: 5, life: 0.75, maxLife: 0.75 });
          }
          const unlockTxt = vicRes.newlyUnlockedLabels && vicRes.newlyUnlockedLabels.length
            ? vicRes.newlyUnlockedLabels.join(' • ')
            : (bInfo ? bInfo.label : '');
          const alphaBadge = vicRes.isFirstAlpha ? '<br><b style="color:#f87171">🏅 HUY HIỆU CHINH PHỤC ĐỘ KHÓ KHÓ (ALPHA)!</b>' : '';
          showAscensionBanner(`👑 CHIẾN THẮNG ${dCfg.icon} ${escHtml(dCfg.label)}! ${firstMainDefeat ? `Lv.Max ➜ <b>${newCap}</b>` : ''}<br><span style="font-size:12px;color:#fff">Mở khóa công thức: ${escHtml(unlockTxt)}</span>${alphaBadge}`);
          logChat(`[ĐỘT PHÁ] ${state.player.name} hạ ${ent.name} [${dCfg.label}] — Mở khóa: ${unlockTxt}!`, 'sys');
          grantExp(0);
        }
        progressQuest('boss', 2);
        saveGame(true);
      } else {
        if (ent.isElite) {
          const rar = rollRarity(3); // Guaranteed Epic or Legendary!
          const rw = window.KNG.WEAPONS[Math.floor(Math.random() * window.KNG.WEAPONS.length)];
          if (rw) {
            if (!state.ownedWeapons.includes(rw.id)) state.ownedWeapons.push(rw.id);
            state.weaponRarities[rw.id] = rar.id;
          }
          addItem('boss_tribute', 1); addItem('element_crystal', 3); addItem('energy_core', 1);
          const sealDrop = ELITE_SEAL_MAP[state.zoneId];
          let sealMsg = '';
          if (sealDrop && Math.random() < 0.40) {
            addItem(sealDrop, 1);
            const sIt = window.KNG.ITEMS[sealDrop];
            sealMsg = sIt ? ` + ${sIt.icon} ${sIt.name}` : ` + ${sealDrop}`;
          }
          if (ent.isAlphaPack || (state.worldEvent && state.worldEvent.type === 'alpha_pack' && state.worldEvent.endsAt > state.time)) {
            state.player.gold = (state.player.gold || 0) + 250;
            addItem('hide', 8); addItem('prime_meat', 4);
            sealMsg += ' + 250G, 8 Da, 4 Thịt Thượng Hạng (Alpha!)';
          }
          progressQuest('boss', 1);
          toast(`★ TINH ANH RƠI ĐỒ [${rar.name}]: ${rw ? rw.icon + ' ' + rw.name : ''} + Cổ Vật Boss${sealMsg}!`, 'good');
        }
        updateBestiary(ent.creatureId, 'killed', ent.element);
        progressQuest('hunt', 1);
      }
    }
  }

  function pickupLooseStone(pr) {
    if (!pr || pr.hp <= 0) return false;
    const stoneQty = 3 + Math.floor(Math.random() * 4);
    const gotFlint = Math.random() < 0.55;
    const flintQty = gotFlint ? (1 + Math.floor(Math.random() * 2)) : 0;
    addItem('stone', stoneQty);
    if (flintQty > 0) addItem('flint', flintQty);
    progressQuest('harvest', 1);
    grantExp(2, { source: 'harvest', skipPet: true });
    floater(pr.x, pr.y - 20, flintQty > 0 ? `+${stoneQty} Đá +${flintQty} Đá lửa` : `+${stoneQty} Đá`, '#dce4f0');
    spawnParticles(pr.x, pr.y - 6, 'dot', 4, '#cbd5e1');
    if (window.KNG.Audio) window.KNG.Audio.play('mine_rock');
    pr.hp = 0;
    pr.regrowAt = state.time + 50 / Math.max(0.2, getWorldRates().resourceRespawn);
    return true;
  }

  function harvestNearby(reach, dmg) {
    const p = state.player;
    const mountSpec = state.mounted && state.activePet ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
    const w = getWeapon();
    const isAxe = w && (w.id === 'stone_axe' || w.id === 'iron_axe');
    const isPick = w && (w.id === 'stone_pick' || w.id === 'iron_pick');
    const ORGANIC_NODES = new Set(['pine','oak','autumn','sakura','willow','bamboo','palm','big_green','big_snow','dead_tree','moss_log','fallen_log','desert_cactus','snow_pine','canopy_ancient','charred_tree','mangrove_tree','bush','tall_grass','fern_cluster','glow_shroom']);
    const BUSH_NODES = new Set(['bush','tall_grass','fern_cluster','glow_shroom']);
    const MINERAL_NODES = new Set(['rock','vine_rock','jagged_rock','metal_node','crystal_node','crystal_cluster','obsidian_node','obsidian_spire','sulfur','ruin_scrap','alloy']);

    for (const pr of state.props) {
      if (pr.hp <= 0 || pr.border) continue;
      if (Math.hypot(pr.x - p.x, pr.y - p.y) < reach) {
        const k = pr.kind;
        if (k === 'loose_stone') {
          if (_p2 && _p2.HarvestValidator) {
            const chk = _p2.HarvestValidator.checkCanHarvest(k, w, mountSpec);
            if (!chk.ok) {
              floater(pr.x, pr.y - 24, '🔒 Cần công cụ!', '#ff7675');
              if (window.KNG.Audio) window.KNG.Audio.play('click');
              return true;
            }
          }
          pickupLooseStone(pr);
          if (!mountSpec && w && w.id !== 'fists') wearWeaponDurability(w, 1);
          return true;
        }
        // ===== v1.6.6: ARK STRICT HARVEST PROFILE LOCKING (0% resource for non-specialists!) =====
        if (mountSpec && window.KNG.getCreatureHarvestProfile) {
          const hpProf = window.KNG.getCreatureHarvestProfile(mountSpec);
          let cat = null;
          if (k === 'metal_node' || k === 'ruin_scrap' || k === 'alloy' || k === 'sulfur') cat = 'ore';
          else if (k === 'crystal_node' || k === 'obsidian_node') cat = 'crystal';
          else if (k === 'rock' || k === 'vine_rock') cat = 'stone';
          else if (BUSH_NODES.has(k)) cat = 'bush';
          else if (ORGANIC_NODES.has(k)) cat = 'wood';
          if (cat && !(hpProf.canHarvest && hpProf.canHarvest[cat])) {
            floater(pr.x, pr.y - 24, '🔒 0% Thu thập!', '#ff7675');
            if (state.time - (state._lastHarvestLockToast || -9) > 1.8) {
              state._lastHarvestLockToast = state.time;
              toast('⚠ Loài thú này không thể khai thác tài nguyên này (Cần Công cụ hoặc Thú chuyên thu thập)!', 'bad');
            }
            if (window.KNG.Audio) window.KNG.Audio.play('click');
            return true;
          }
        }
        if (_p2 && _p2.HarvestValidator) {
          const chk = _p2.HarvestValidator.checkCanHarvest(k, w, mountSpec);
          if (!chk.ok) {
            floater(pr.x, pr.y - 24, '🔒 Cần công cụ!', '#ff7675');
            if (state.time - (state._lastHarvestLockToast || -9) > 1.8) {
              state._lastHarvestLockToast = state.time;
              toast(chk.lockMessage, 'bad');
            }
            if (window.KNG.Audio) window.KNG.Audio.play('click');
            return true;
          }
        }
        const toolLv = getEnh('w:' + state.player.weaponId).lv;
        const toolMult = 1 + toolLv * 0.1;
        const harvestPet = (state.mounted && state.activePet) ? state.activePet : null;
        // Resolve nodeSize tier from EnvFlora / EnvWorldNodes for ARK v1.8.9 Harvest Matrix
        let nodeSize = pr.sizeTier || 'medium';
        if (ORGANIC_NODES.has(k) && window.KNG.EnvFlora && window.KNG.EnvFlora.getNodeTraits) {
          const ft = window.KNG.EnvFlora.getNodeTraits(pr, state.zoneId);
          if (ft && ft.tier && ft.tier.id) nodeSize = ft.tier.id === 'compact' ? 'small' : ft.tier.id;
        } else if (MINERAL_NODES.has(k) && window.KNG.EnvWorldNodes && window.KNG.EnvWorldNodes.getNodeTraits) {
          const mt = window.KNG.EnvWorldNodes.getNodeTraits(pr, state.zoneId);
          if (mt && mt.tier && mt.tier.id) nodeSize = mt.tier.id === 'compact' ? 'small' : mt.tier.id;
        }
        const arkMat = window.KNG.ArkHarvestMatrix;
        if (arkMat && arkMat.computeHarvestResult) {
          const hRes = arkMat.computeHarvestResult({
            propKind: k,
            nodeSize,
            weapon: w,
            pet: harvestPet,
            mountSpec
          });
          if (hRes.blocked) {
            if (hRes.selfDamage > 0 && !isPlayerImmune()) {
              state.player.hp = Math.max(1, state.player.hp - hRes.selfDamage);
            }
            floater(pr.x, pr.y - 24, '🔒 0% Thu thập!', '#ff7675');
            if (state.time - (state._lastHarvestLockToast || -9) > 1.8) {
              state._lastHarvestLockToast = state.time;
              toast('⚠ ' + (hRes.reason || 'Không thể khai thác loại tài nguyên này!'), 'bad');
            }
            if (window.KNG.Audio) window.KNG.Audio.play('click');
            return true;
          }
          pr.hp -= dmg;
          pr.shakeT = 0.24;
          if (!mountSpec) wearWeaponDurability(w, 1);
          if (hRes.selfDamage > 0 && !isPlayerImmune()) {
            state.player.hp = Math.max(1, state.player.hp - hRes.selfDamage);
            floater(state.player.x, state.player.y - 36, `-${hRes.selfDamage} Đấm tay`, '#ff9e7d');
          }
          const hPre = harvestPet ? '🐾 ' : '';
          const putH = (id, q) => routeLoot(id, q, harvestPet, pr.x, pr.y, true);
          const gotParts = [];
          const wHarvestRate = getWorldRates().harvest;
          const silverTideMult = (state.worldEvent && state.worldEvent.type === 'silver_tide' && state.worldEvent.endsAt > state.time && SILVER_TIDE_ZONES.has(state.zoneId)) ? 2 : 1;
          Object.entries(hRes.items || {}).forEach(([id, q]) => {
            const qty = Math.max(1, Math.round(q * toolMult * wHarvestRate * silverTideMult));
            putH(id, qty);
            const iName = (window.KNG.ITEMS && window.KNG.ITEMS[id] && window.KNG.ITEMS[id].name) || id;
            gotParts.push(`+${qty} ${iName}`);
          });
          if (gotParts.length) floater(pr.x, pr.y - 24, hPre + gotParts.slice(0, 2).join(' '), MINERAL_NODES.has(k) ? '#ffd27d' : '#a5f59d');
          if (hRes.exp > 0) grantExp(hRes.exp, { source: 'harvest', skipPet: !harvestPet });
          const pCol = MINERAL_NODES.has(k) ? '#cbd5e1' : (BUSH_NODES.has(k) ? '#56bd5e' : '#8d6e4c');
          spawnParticles(pr.x, pr.y - 12, 'dot', 5, pCol);
          if (window.KNG.Audio) window.KNG.Audio.play(MINERAL_NODES.has(k) ? 'mine_rock' : 'chop_wood');
          if (pr.hp <= 0) {
            progressQuest('harvest', 1);
            if (handleMeteorNodeBroken(pr, harvestPet)) return true;
            pr.falling = ORGANIC_NODES.has(k) && !BUSH_NODES.has(k) ? { t: 0, dur: 0.25, dir: state.player.x <= pr.x ? 1 : -1 } : null;
            const regrowDurSec = 35 / Math.max(0.2, getWorldRates().resourceRespawn);
            pr.regrowAt = state.time + regrowDurSec;
          }
          return true;
        }
        const isOrg = ORGANIC_NODES.has(k);
        const isMin = MINERAL_NODES.has(k);
        const trikeBoost = (mountSpec && mountSpec.gatherBonus === 'wood_berry' && isOrg) ? 3 : 1;
        const ankyloBoost = (mountSpec && mountSpec.gatherBonus === 'stone_alloy' && isMin) ? 3 : 1;
        const mult = Math.max(1, Math.round(Math.max(trikeBoost, ankyloBoost) * toolMult * getWorldRates().harvest));
        pr.hp -= dmg;
        pr.shakeT = 0.24;
        if (!mountSpec) wearWeaponDurability(w, 1);

        let pCol = '#8d6e4c';
        const putH = (id, q) => routeLoot(id, q, harvestPet, pr.x, pr.y, true);
        const hPre = harvestPet ? '🐾 ' : '';
        if (k === 'ruin_scrap' || k === 'alloy') {
          pCol = '#38bdf8';
          const scrap = 2 * mult, al = 1 * mult;
          putH('tech_scrap', scrap); putH('alloy', al);
          if (Math.random() < 0.40) putH('chip', 1);
          if (Math.random() < 0.35) putH('optic_wire', 1);
          if ((state.zoneId === 'steel_ruins' || state.zoneId === 'cave_core') && Math.random() < 0.15) putH('energy_core', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${scrap} Linh kiện +${al} Hợp kim`, '#78f4ff');
        } else if (k === 'metal_node') {
          pCol = '#ffd27d';
          const ore = (isPick ? 3 : 2) * mult, st = 1 * mult;
          putH('iron_ore', ore); putH('stone', st);
          if (Math.random() < 0.12) putH('gold_ore', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${ore} Quặng sắt +${st} Đá`, '#ffd27d');
        } else if (k === 'crystal_node') {
          pCol = '#4be0ff';
          const cr = 2 * mult;
          putH('crystal', cr); putH('stone', 1);
          if (state.zoneId === 'snow_peaks' || state.zoneId === 'cave_ice') putH('blue_crystal', 1);
          else if (state.zoneId === 'volcano_ash' || state.zoneId === 'red_canyon') putH('red_crystal', 1);
          else if (state.zoneId.startsWith('cave_')) putH('amber', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${cr} Pha lê`, '#8cf2ff');
        } else if (k === 'obsidian_node') {
          pCol = '#9a7ec9';
          const ob = 2 * mult;
          putH('obsidian', ob); putH('stone', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${ob} Hắc diện thạch`, '#c9a8ff');
        } else if (k === 'sulfur') {
          pCol = '#fde047';
          const sf = 2 * mult, lvSt = 1 * mult;
          putH('sulfur', sf); putH('lava_stone', lvSt);
          floater(pr.x, pr.y - 24, `${hPre}+${sf} Lưu huỳnh +${lvSt} Đá lửa nham`, '#ffe866');
        } else if (k === 'rock' || k === 'vine_rock') {
          // STRICTLY 0% wood & 0% fiber from regular rocks!
          pCol = '#cbd5e1';
          const stQty = (isPick ? 1 : isAxe ? 3 : 2) * mult;
          const flQty = (isPick ? 3 : 1) * mult;
          putH('stone', stQty); putH('flint', flQty);
          if (Math.random() < 0.15) putH('limestone', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${stQty} Đá +${flQty} Đá lửa`, '#d8e0eb');
          if (window.KNG.Audio) window.KNG.Audio.play('mine_rock');
        } else if (BUSH_NODES.has(k)) {
          // Bushes & Herbs: ONLY fiber + berry (+ small seed chance) — 0% wood, 0% stone!
          pCol = '#56bd5e';
          const fib = 2 * mult, ber = 2 * mult;
          putH('fiber', fib); putH('berry', ber);
          if (Math.random() < 0.25) putH('seed', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${fib} Sợi +${ber} Quả dại`, '#a5f59d');
        } else {
          // Trees & Logs: ONLY wood (or bamboo) + thatch (+ occasional resin) — 0% stone/metal!
          pCol = '#8d6e4c';
          const wItem = k === 'bamboo' ? 'bamboo' : 'wood';
          const wQty = (isAxe ? 3 : isPick ? 1 : 2) * mult;
          const tQty = (isPick ? 3 : 1) * mult;
          putH(wItem, wQty); putH('thatch', tQty);
          if ((k === 'pine' || k === 'oak') && Math.random() < 0.25) putH('resin', 1);
          floater(pr.x, pr.y - 24, `${hPre}+${wQty} ${k === 'bamboo' ? 'Tre' : 'Gỗ'} +${tQty} Rơm`, '#b5f59d');
          if (window.KNG.Audio) window.KNG.Audio.play('chop_wood');
        }
        spawnParticles(pr.x, pr.y - 12, 'dot', 5, pCol);

        if (pr.hp <= 0) {
          if (handleMeteorNodeBroken(pr, harvestPet)) return true;
          const regrowDurSec = 35 / Math.max(0.2, getWorldRates().resourceRespawn);
          pr.regrowAt = state.time + regrowDurSec;
        }
        return true;
      }
    }
    return false;
  }

  // ===== v2.3.7: Melee Cleave / Splash AoE Helper (Zero Friendly-Fire, Skip Sleeping/Hackable) =====
  function applyCreatureMeleeCleave(attacker, spec, primaryTarget, ang, primaryDmg, opts) {
    if (!spec || !attacker) return 0;
    const o = opts || {};
    const prof = window.KNG.getAttackProfile ? window.KNG.getAttackProfile(spec) : { bodyRadius: 20, meleeReach: 48, arc: Math.PI * 0.75 };
    const cl = window.KNG.getMeleeCleaveProfile ? window.KNG.getMeleeCleaveProfile(spec) : { maxExtra: 1, dmgRatio: 0.45, arcMult: 0.68 };
    if (!cl || cl.maxExtra <= 0) return 0;
    const myR = getBodyRadius(attacker, spec);
    const reach = prof.meleeReach || 48;
    const halfArc = Math.min(Math.PI, ((prof.arc || 1.9) * cl.arcMult) * 0.5);
    const splashDmg = Math.max(1, Math.round(primaryDmg * cl.dmgRatio));
    const cands = [];
    const inCone = (tx, ty, tr) => {
      const ed = Math.max(0, Math.hypot(tx - attacker.x, ty - attacker.y) - myR - tr);
      if (ed > reach + 10) return false;
      let da = Math.atan2(ty - attacker.y, tx - attacker.x) - ang;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      return Math.abs(da) <= halfArc;
    };
    if (o.fromPlayerSide) {
      const ents = state.entities || [];
      for (let i = 0; i < ents.length; i++) {
        const en = ents[i];
        if (!en || en === primaryTarget || en.dead || en.sleeping || en.hackable || en.isDummy) continue;
        const tr = getBodyRadius(en, en.spec);
        if (inCone(en.x, en.y, tr)) cands.push({ ref: en, kind: 'wild', d: Math.hypot(en.x - attacker.x, en.y - attacker.y) });
      }
      cands.sort((a, b) => a.d - b.d);
      const count = Math.min(cl.maxExtra, cands.length);
      for (let i = 0; i < count; i++) {
        damageEntity(cands[i].ref, splashDmg, { attackerId: o.attackerId || attacker.uid || 'player', elem: o.elem, color: o.color || prof.projColor });
      }
      return count;
    } else if (o.isWild) {
      // Wild mob cleave ONLY hits player-side targets (never hits same-side wilds or sleeping mobs!)
      if (primaryTarget !== state.player && !isPlayerImmune() && inCone(state.player.x, state.player.y, 14)) {
        cands.push({ ref: state.player, kind: 'player', d: Math.hypot(state.player.x - attacker.x, state.player.y - attacker.y) });
      }
      (state.pets || []).forEach(pt => {
        if (!pt || pt === primaryTarget || pt.zoneId !== state.zoneId || pt.hp <= 0) return;
        const ptSp = window.KNG.CREATURE_MAP[pt.creatureId];
        if (inCone(pt.x, pt.y, getBodyRadius(pt, ptSp))) {
          cands.push({ ref: pt, kind: 'pet', d: Math.hypot(pt.x - attacker.x, pt.y - attacker.y) });
        }
      });
      cands.sort((a, b) => a.d - b.d);
      const count = Math.min(cl.maxExtra, cands.length);
      for (let i = 0; i < count; i++) {
        const c = cands[i];
        if (c.kind === 'player') {
          applyIncomingDamageToPlayerOrMount(splashDmg, o.color || '#ff7a5e', attacker);
        } else {
          const pd = computeArkMitigatedPetDmg(c.ref, splashDmg * getWorldRates().wildDmg);
          if (pd > 0) { c.ref.hp -= pd; c.ref.hitFlash = 0.1; c.ref.lastCombatAt = state.time; c.ref.lastDamagedAt = state.time; }
          floater(c.ref.x, c.ref.y - 32, '-' + pd, '#ff8e72');
          if (c.ref.hp <= 0) killTamedPetPermanently(c.ref, 'bị đánh lan bởi ' + attacker.name);
        }
      }
      return count;
    }
    return 0;
  }

  function performAttack() {
    if (state.whistleAim || isWhistleRadialOpen() || performance.now() < (state._suppressAttackUntil || 0)) return;
    const p = state.player; if (p.atkCd > 0) return;
    if (state.equippedSnare && !state.mounted) return;
    // Mounted Primary Attack: strictly front cone Bite/Peck/Claw (95°-115°, Secondary = Tail Swipe / Stomp via RMB / Q)
    if (state.mounted && state.activePet && window.KNG.getAttackProfile) {
      const pet = state.activePet;
      const msp = window.KNG.CREATURE_MAP[pet.creatureId];
      const prof = window.KNG.getAttackProfile(msp);
      ensurePetStamina(pet, msp);
      p.atkCd = ((prof.cd || 1) * ((pet.frenzyTimer || 0) > 0 ? 0.80 : 1)) / (window.KNG.ArkCreatureSkillsV222 ? window.KNG.ArkCreatureSkillsV222.getActorAtkSpeedMult(pet) : 1);
      pet.sta = Math.max(0, pet.sta - 2);
      state.mountPreviewT = 0.45;
      const ang = p.aimAngle || 0;
      const myR = getBodyRadius(p, msp);
      const reach = prof.meleeReach || 52;
      const move = (window.KNG.getMeleeComboMove && window.KNG.getMeleeComboMove(msp, 0, false)) || { style: prof.attackStyle, fx: 'bite', arc: 1.0, dmgMult: 1, kbMult: 0.45 };
      let mAtk = Math.round(pet.atk * (state.tameAuraTimer > 0 ? 2 : 1) * (pet.mateBoost ? 1.15 : 1) * (move.dmgMult || 1));
      let consumedMountStealth = false;
      spawnAnatomicalFX(pet, msp, ang, p.x + Math.cos(ang) * (myR + reach * 0.55), p.y + Math.sin(ang) * (myR + reach * 0.55) - 6, move);
      let hit = false;
      const frontHalfArc = 0.96; // ~110° front cone
      state.entities.forEach(e => {
        if (e.dead) return;
        const tgtR = getBodyRadius(e, e.spec);
        const edgeD = getEdgeDist(p, e, myR, tgtR);
        if (edgeD > reach) return;
        let da = Math.atan2(e.y - p.y, e.x - p.x) - ang;
        while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > frontHalfArc) return;
        hit = true;
        let finalMAtk = mAtk;
        if (window.KNG.ArkCreatureSkillsV222 && !consumedMountStealth) {
          finalMAtk = Math.round(mAtk * window.KNG.ArkCreatureSkillsV222.getActorAtkMult(pet, true, e, state, getSkillV222Api()));
          consumedMountStealth = true;
        }
        damageEntity(e, finalMAtk, { attackerId: pet.uid, elem: pet.element, bleed: Math.random() < (move.bleedChance || 0), torpor: move.torpor || undefined, color: prof.projColor });
        if (move.status && !e.dead) applyStatus(e, move.status, 1, pet.uid);
        if (move.stunChance && !e.isBoss && !e.isDummy && !e.immovable && Math.random() < move.stunChance) e.stunTimer = Math.max(e.stunTimer || 0, 0.6);
        if (!e.isDummy && !e.immovable) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          const kb = (prof.knockback || 24) * (move.kbMult || 0.45);
          e.x += Math.cos(ka) * kb; e.y += Math.sin(ka) * kb;
        }
      });
      // Active harvesting / carnivore corpse-eating ONLY via deliberate Attack press (0% drops when trampling)
      if (hit) {
        tryDestroyEnvProps(p, msp, { active: true, radius: reach + myR * 0.7 });
      } else if (!(window.KNG.canSpeciesEatCorpse && window.KNG.canSpeciesEatCorpse(msp) && harvestNearestCorpse(Math.min(118, reach + myR + 24), Math.max(28, Math.round(mAtk * 0.85)), { pet, spec: msp }))) {
        if (!harvestNearestCorpse(Math.min(115, reach + myR), 28)) harvestNearby(Math.min(115, reach + myR), 28);
      }
      return;
    }

    const w = getWeapon();
    if (window.KNG.ArkDurabilityV226 && window.KNG.ArkDurabilityV226.isBroken('weapon', w.id, state)) {
      window.KNG.ArkDurabilityV226.notifyBrokenUse('weapon', w.id, state, toast);
      p.atkCd = 0.35;
      return;
    }
    const wk = 'w:' + w.id, wEnh = getEnh(wk), wEnhMult = 1 + wEnh.lv * 0.1;
    const cdMult = hasSub(wk, 'fire_rate') ? 0.85 : 1.0;
    if (weaponCtrl) {
      const invAd = getInvAmmoAdapter(w);
      const atkSpdBonus = hasSub(wk, 'fire_rate') ? 0.15 : 0;
      const pSt = { stamina: p.sta, attackSpeedBonus: atkSpdBonus };
      const res = weaponCtrl.tryAttack(w.id, w, pSt, invAd);
      if (!res.ok) {
        if (res.reason === 'no_stamina') { flashStaBar(); toast('⚡ Không đủ Thể lực!', 'bad'); }
        else if (res.reason === 'empty_mag_auto_reload') toast(`🔄 Hết băng — Đang nạp ${w.name}...`, 'info');
        else if (res.reason === 'no_ammo') toast(`Hết ${w.ammo && window.KNG.ITEMS[w.ammo] ? window.KNG.ITEMS[w.ammo].name : 'đạn'}!`, 'bad');
        return;
      }
      p.sta = Math.max(0, pSt.stamina);
      p.atkCd = weaponCtrl.cooldownTimer;
    } else {
      if (w.ammo && (state.inv[w.ammo] || 0) <= 0) { toast(`Hết ${window.KNG.ITEMS[w.ammo].name}!`, 'bad'); p.atkCd = 0.35; return; }
      if (w.ammo) state.inv[w.ammo] -= 1;
      p.atkCd = w.cd * cdMult; p.sta = Math.max(0, p.sta - 2);
    }
    if (window.KNG.Audio) {
      if (w.mode === 'melee') window.KNG.Audio.play('swing');
      else if (w.id && (w.id.includes('bow') || w.id.includes('crossbow') || w.id.includes('blowgun'))) window.KNG.Audio.play('bow');
      else if (w.id && (w.id.includes('plasma') || w.id.includes('ion') || w.id.includes('emp'))) window.KNG.Audio.play('railgun');
      else window.KNG.Audio.play('gun');
    }
    const ang = p.aimAngle, rar = getRarityObj((state.weaponRarities || {})[w.id]);
    const baseDmg = p.atk + Math.round(w.dmg * rar.mult * wEnhMult);
    let bonusTorpor = (w.torpor ? Math.round(w.torpor * rar.mult * wEnhMult) : 0) + (hasSub(wk, 'torpor_plus') ? 22 : 0);
    let bonusEmp = w.emp || 0;
    let projColor = w.color;
    // Quick Ammo Mode Toggle for ranged weapons (Normal <-> Tranq <-> EMP)
    if (w.mode !== 'melee' && state.ammoMode && state.ammoMode !== 'normal') {
      if (state.ammoMode === 'tranq') {
        if ((state.inv.tranq_dart || 0) > 0) {
          state.inv.tranq_dart -= 1; bonusTorpor += 65; projColor = '#d48aff';
        } else {
          state.ammoMode = 'normal'; toast('Hết Đạn Mê — tự chuyển về Đạn Thường!', 'info');
        }
      } else if (state.ammoMode === 'emp') {
        if ((state.inv.super_emp_cell || 0) > 0) {
          state.inv.super_emp_cell -= 1; bonusEmp += 145; projColor = '#00f7ff';
        } else if ((state.inv.emp_cell || 0) > 0) {
          state.inv.emp_cell -= 1; bonusEmp += 55; projColor = '#2ae8ff';
        } else {
          state.ammoMode = 'normal'; toast('Hết Pin EMP — tự chuyển về Đạn Thường!', 'info');
        }
      }
    }
    const subElem = hasSub(wk, 'elem_burn') ? 'fire' : hasSub(wk, 'elem_freeze') ? 'ice' : hasSub(wk, 'elem_shock') ? 'lightning' : hasSub(wk, 'elem_venom') ? 'poison' : w.id === 'acid_gun' ? 'acid' : w.elem;
    const critMult = hasSub(wk, 'crit_dmg') ? 1.28 : 1.0;

    if (w.mode === 'melee') {
      p.swingT = 1.0;
      if (window.KNG.PixelFxVFX) {
        const wProf = window.KNG.PixelFxVFX.getWeaponAttackProfile ? window.KNG.PixelFxVFX.getWeaponAttackProfile(w, cdMult) : null;
        if (wProf && !wProf.isRanged) {
          window.KNG.PixelFxVFX.spawn(wProf.id, p.x + Math.cos(ang) * 20, p.y - 8 + Math.sin(ang) * 20, {
            angle: ang,
            palette: subElem || wProf.palette,
            playbackRate: wProf.playbackRate,
            scale: wProf.scale,
            windup: wProf.windup,
            impactRatio: wProf.impactRatio,
            hitStop: wProf.hitStop,
            shake: wProf.shake,
            state: (wProf.hitStop || wProf.shake) ? state : null
          });
        }
      } else {
        state.fx.push({ kind: 'slash', x: p.x + Math.cos(ang) * 18, y: p.y + Math.sin(ang) * 18, r: Math.min(82, w.range * 0.85), ang, color: w.color, lineW: w.iceWave ? 10 : 8, life: 0.24, maxLife: 0.24 });
      }
      let hitEnemy = false;
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) <= w.range + 22 * (e.scale || 1)) {
          const isCrit = Math.random() < 0.2;
          if (isCrit && window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.vibrate) window.KNG.ArkSurvivalV220.vibrate('crit');
          hitEnemy = true; damageEntity(e, baseDmg * (isCrit ? critMult : 1), { elem: subElem, bleed: w.id === 'iron_sword' || w.id === 'bone_spear' || w.id === 'boss_ignis_blade', torpor: bonusTorpor || undefined, color: w.color });
        }
      });
      if (w.iceWave) {
        state.projectiles.push({
          x: p.x + Math.cos(ang) * 26, y: p.y - 8 + Math.sin(ang) * 26,
          vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
          life: 0.58, dmg: Math.round(baseDmg * 0.8), color: '#8ff0ff', radius: 14,
          elem: 'ice', status: 'frost', pierce: true
        });
      }
      if (hitEnemy) wearWeaponDurability(w, 1);
      if (!hitEnemy && !harvestNearestCorpse(88, 24)) harvestNearby(88, 22);
    } else if (w.mode === 'spread') {
      wearWeaponDurability(w, (w.id === 'bow' || w.id === 'blowpipe') ? 0.8 : 1);
      p.recoil = state.sitting ? 0.65 : 1.0;
      const sprStep = state.sitting ? 0.14 * 0.65 : 0.14;
      const pellets = w.pellets || 5;
      const mid = (pellets - 1) / 2;
      spawnParticles(p.x, p.y - 10, 'shell', 1, '#ffd24d');
      const spreadLife = w.range / w.speed;
      for (let i = 0; i < pellets; i++) {
        const a = ang + (i - mid) * sprStep;
        state.projectiles.push({
          x: p.x, y: p.y - 10, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed,
          life: spreadLife, maxLife: spreadLife, dmg: Math.round(baseDmg * (pellets <= 3 ? 0.85 : 0.72)),
          vfxId: (w.id && w.id.includes('bow')) ? 'arrow' : 'bullet-tracer',
          vfxScale: (w.id && w.id.includes('bow')) ? 0.75 : 0.65,
          elem: subElem, status: w.acid ? 'poison' : undefined, status2: w.acid ? 'acid' : undefined,
          torpor: bonusTorpor || undefined, emp: bonusEmp || undefined, color: projColor, radius: w.acid ? 5 : 4
        });
      }
    } else if (w.id === 'boss_aether_railgun') {
      wearWeaponDurability(w, 1);
      p.recoil = state.sitting ? 0.65 : 1.0;
      state.camShake = Math.max(state.camShake || 0, 0.2);
      const ex = p.x + Math.cos(ang) * w.range, ey = p.y - 10 + Math.sin(ang) * w.range;
      if (window.KNG.PixelFxVFX) {
        window.KNG.PixelFxVFX.spawnBeam('arcane-beam', p.x, p.y - 10, ex, ey, { palette: 'aether', playbackRate: 1.0, state, hitStop: 0.045, shake: 0.22 });
      }
      state.fx.push({ line: true, x: p.x, y: p.y - 10, tx: ex, ty: ey, color: '#00f7ff', lineW: 10, life: 0.24, maxLife: 0.24 });
      state.fx.push({ line: true, x: p.x, y: p.y - 10, tx: ex, ty: ey, color: '#ffffff', lineW: 3, life: 0.22, maxLife: 0.22 });
      const dx = ex - p.x, dy = ey - (p.y - 10), l2 = Math.max(1, dx * dx + dy * dy);
      (state.entities || []).forEach(e => {
        if (e.dead) return;
        const t = Math.max(0, Math.min(1, ((e.x - p.x) * dx + (e.y - 10 - (p.y - 10)) * dy) / l2));
        const px = p.x + dx * t, py = (p.y - 10) + dy * t;
        if (Math.hypot(e.x - px, (e.y - 10) - py) <= 28 * (e.scale || 1) + 14) {
          damageEntity(e, baseDmg, { elem: 'lightning', armorPierce: true, emp: bonusEmp || undefined, torpor: bonusTorpor || undefined, crit: Math.random() < (w.crit || 0.45), color: '#00f7ff' });
          applyStatus(e, 'shock', 1, 'player');
        }
      });
    } else {
      wearWeaponDurability(w, (w.id === 'bow' || w.id === 'blowpipe') ? 0.8 : 1);
      p.recoil = state.sitting ? 0.65 : 1.0;
      spawnParticles(p.x, p.y - 10, 'shell', 1, '#ffd24d');
      const rProf = (window.KNG.PixelFxVFX && window.KNG.PixelFxVFX.getWeaponAttackProfile) ? window.KNG.PixelFxVFX.getWeaponAttackProfile(w, cdMult) : null;
      const projLife = w.range / w.speed;
      if (window.KNG.PixelFxVFX && rProf && rProf.isRanged) {
        window.KNG.PixelFxVFX.spawn(rProf.muzzleId || 'hit-flash', p.x + Math.cos(ang) * 18, p.y - 10 + Math.sin(ang) * 18, {
          angle: ang, palette: subElem || rProf.palette, playbackRate: rProf.muzzleRate || 1.65, scale: rProf.muzzleScale || 0.52
        });
      }
      state.projectiles.push({
        x: p.x, y: p.y - 10, vx: Math.cos(ang) * w.speed, vy: Math.sin(ang) * w.speed,
        life: projLife, maxLife: projLife, dmg: baseDmg, color: projColor, radius: w.splashR ? 8 : (w.mode === 'harpoon' ? 6 : 5),
        vfxId: (rProf && rProf.vfxId) || 'bullet-tracer',
        vfxScale: (rProf && rProf.vfxScale) || 0.72,
        elem: subElem, status: w.splashR ? 'burn' : (w.chainLightning ? 'shock' : undefined),
        splashR: w.splashR || 0, chainLightning: !!w.chainLightning, armorPierce: !!w.armorPierce,
        torpor: bonusTorpor || undefined, emp: bonusEmp || undefined, crit: w.crit && Math.random() < w.crit, harpoon: w.mode === 'harpoon'
      });
    }
  }

  function cycleAmmoMode() {
    const order = ['normal', 'tranq', 'emp'];
    const cur = state.ammoMode || 'normal';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    state.ammoMode = next;
    const empTot = (state.inv.emp_cell || 0) + (state.inv.super_emp_cell || 0);
    const lbl = next === 'tranq' ? `💤 Đạn Mê (${state.inv.tranq_dart || 0})` : next === 'emp' ? `⚡ Đạn EMP (${empTot}${(state.inv.super_emp_cell||0)>0?' • Siêu:'+state.inv.super_emp_cell:''})` : '🎯 Đạn Thường';
    toast(`Đã chuyển chế độ: ${lbl}`, 'info');
    updateHUD();
  }

  function performMountRoar() {
    if (!state.mounted || !state.activePet) return;
    const sp = window.KNG.CREATURE_MAP[state.activePet.creatureId];
    const prof = window.KNG.getAttackProfile && window.KNG.getAttackProfile(sp);
    if (!prof || !prof.canRoar) { toast('Loài này không có chiêu Gầm Vang!', 'info'); return; }
    if (state.activePet.roarCd > 0) { toast(`Chờ ${Math.ceil(state.activePet.roarCd)}s để gầm lại!`, 'info'); return; }
    ensurePetStamina(state.activePet, sp);
    const roarStaCost = 10 * getWorldRates().staminaDrain;
    if (state.activePet.sta < roarStaCost) { flashStaBar(); toast('⚡ Thú không đủ Thể lực để Gầm (cần 10)!', 'bad'); return; }
    state.activePet.sta = Math.max(0, state.activePet.sta - roarStaCost);
    state.activePet.roarCd = 8; state.activePet.specialCd = 8; state.activePet.specialMaxCd = 8;
    state.activePet.roarT = 0.65;
    state.camShake = 0.35;
    if (window.KNG.Audio) window.KNG.Audio.playCreature('roar', (sp && sp.sizeTier) || 3);
    state.fx.push({ kind: 'roar', x: state.player.x, y: state.player.y, r: 220, color: '#ffe169', life: 0.55, maxLife: 0.55 });
    state.entities.forEach(e => {
      if (!e.dead && !e.isBoss && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 260) {
        e.intimidated = 6;
        floater(e.x, e.y - 44, '😨 -15% ATK/DEF', '#ffb866');
      }
    });
    toast(`🦁 ${state.activePet.name} GẦM VANG uy hiếp kẻ địch (-15% ATK/DEF 6s)!`, 'good');
  }

  function toggleDive() {
    const zone = window.KNG.ZONES[state.zoneId];
    if (!zone) return;
    if (state.diving) {
      state.diving = false;
      state.player.elev = 0;
      toast('🌊 Đã nổi lên mặt nước!', 'info');
      updateHUD(); return;
    }
    if (state.mounted && state.activePet) {
      const mSp = window.KNG.CREATURE_MAP[state.activePet.creatureId];
      if (mSp && mSp.habitat === 'air') {
        toast('⚠ Không thể lặn khi đang cưỡi Thú Bay!', 'bad'); return;
      }
      if (mSp && mSp.habitat === 'land' && !isAmphibiousSpecies(mSp)) {
        toast('⚠ Thú trên cạn không thể lặn sâu!', 'bad'); return;
      }
    }
    if (!canDiveAt(zone, state.player.x, state.player.y)) {
      toast('Hãy ra vùng Nước Sâu (Sông sâu / Biển / Đại dương) để Lặn!', 'info'); return;
    }
    state.diving = true; state.flying = false; state.sitting = false;
    toast('🤿 Đã lặn xuống Đáy Đại Dương! (C: Nổi lên)', 'good');
    updateHUD();
  }

  function startQAim() {
    const p = state.player;
    if (currentModal || !p) return;
    // When mounted, Q / mobile skill-Q fires the species' Secondary Attack (Tail Swipe / Ground Stomp)
    if (state.mounted && state.activePet) {
      triggerMountSecondaryAttack(p.aimAngle);
      return;
    }
    if (p.qCd > 0) return;
    if (state.qAiming && state.qAiming.active) return;
    const ang = p.aimAngle || 0;
    const dist = 140;
    let tx = p.x + Math.cos(ang) * dist, ty = p.y + Math.sin(ang) * dist;
    if (state.mouseWorld) {
      const dx = state.mouseWorld.x - p.x, dy = state.mouseWorld.y - p.y, d = Math.hypot(dx, dy);
      if (d > 8) {
        const clamped = Math.min(280, d);
        tx = p.x + (dx / d) * clamped; ty = p.y + (dy / d) * clamped;
      }
    }
    state.qAiming = { active: true, angle: ang, x: tx, y: ty, startAt: performance.now(), held: false };
  }

  function updateQAimWorld(wx, wy) {
    if (!state.qAiming || !state.qAiming.active) return;
    const p = state.player;
    const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
    if (d < 4) return;
    const ang = Math.atan2(dy, dx);
    const clamped = Math.min(280, d);
    state.qAiming.angle = ang;
    state.qAiming.x = p.x + Math.cos(ang) * clamped;
    state.qAiming.y = p.y + Math.sin(ang) * clamped;
    p.aimAngle = ang;
    p.faceX = Math.cos(ang) >= 0 ? 1 : -1;
  }

  function finishQAim() {
    if (!state.qAiming || !state.qAiming.active) return;
    const qa = state.qAiming;
    qa.held = (performance.now() - qa.startAt) >= 220;
    state.qAiming = null;
    performSkillQ(qa);
  }

  function performSkillQ(qa) {
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    if (p.qCd > 0) return;
    p.qCd = hero.skillCd;
    const castAngle = (qa && qa.held) ? qa.angle : p.aimAngle;
    const castX = (qa && qa.held) ? qa.x : (p.x + Math.cos(castAngle) * 44);
    const castY = (qa && qa.held) ? qa.y : (p.y + Math.sin(castAngle) * 44);
    toast(`⚡ ${hero.skillName}!`, 'info');
    if (hero.skillType === 'arrow_fan') {
      p.speedBuff = 3.5;
      p.recoil = 1.0;
      if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('fire-ring', p.x, p.y, { scale: 0.75, palette: 'nature' });
      for (let i = -3; i <= 3; i++) {
        const a = castAngle + i * 0.16;
        state.projectiles.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, life: 0.75, dmg: p.atk * 1.9 + 20, color: '#8dff75', radius: 5, vfxId: 'arrow', elem: 'nature' });
      }
    } else if (hero.skillType === 'beast_aura') {
      state.tameAuraTimer = 8;
      if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('healing-ring', p.x, p.y, { scale: 1.25, palette: 'gold' });
      if (state.activePet) { state.activePet.hp = state.activePet.maxHp; floater(state.activePet.x, state.activePet.y - 32, 'Hào Quang x2 DMG!', '#ffd866'); }
      state.fx.push({ x: p.x, y: p.y, r: 135, color: '#ffd866', life: 0.55, maxLife: 0.55 });
    } else if (hero.skillType === 'deploy_turret') {
      state.turrets.push({ x: castX, y: castY, life: 18, cd: 0.1 });
      if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('emp-blast', castX, castY, { scale: 0.85, palette: 'aether' });
      state.fx.push({ x: castX, y: castY, r: 52, color: '#2ae8ff', life: 0.35, maxLife: 0.35 });
    } else if (hero.skillType === 'jet_shield') {
      p.shield = Math.max(p.shield, Math.round(p.maxHp * 0.45));
      if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('frost-nova', p.x, p.y, { scale: 1.2, palette: 'aether', state, hitStop: 0.035, shake: 0.18 });
      state.fx.push({ x: p.x, y: p.y, r: 145, color: '#7a8eff', life: 0.45, maxLife: 0.45 });
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 150) {
          damageEntity(e, p.atk * 2.2 + 24, { color: '#9eb0ff' });
          if (!e.isDummy && !e.immovable) {
            const a = Math.atan2(e.y - p.y, e.x - p.x); e.x += Math.cos(a) * 55; e.y += Math.sin(a) * 55;
          }
        }
      });
    }
  }

  function performDash() {
    const p = state.player, zone = window.KNG.ZONES[state.zoneId];
    const dashStaCost = 18 * getWorldRates().staminaDrain;
    if (p.dashCd > 0 || p.sta < dashStaCost || !zone) return;
    const arm = window.KNG.ARMORS.find(a => a.id === p.armorId);
    const dashMult = (p.armorTraits && p.armorTraits.dashCdMult) || (arm && arm.dashCdMult) || 1;
    state.sitting = false;
    p.sta = Math.max(0, p.sta - dashStaCost); p.dashCd = 0.85 * dashMult; p.dashIframes = 0.20;
    const ang = p.aimAngle || 0;
    state.dashState = { t: 0.20, maxT: 0.20, ang, ghostCd: 0 };
    // Backward footstep dust burst at launch point
    spawnParticles(p.x - Math.cos(ang) * 10, p.y + 8 - Math.sin(ang) * 8, 'dot', 7, zone.id === 'snow_peaks' ? '#e6f5ff' : zone.id === 'beach' ? '#f0d99e' : '#c9d9e6');
    state.fx.push({ x: p.x, y: p.y, r: 22, color: '#aef7ff', life: 0.22, maxLife: 0.22 });
  }

  function collectSpyglassTargets() {
    const p = state.player, list = [];
    (state.entities || []).forEach(e => {
      if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) <= 780) list.push({ kind: 'wild', id: e.id, label: `[Lv.${e.lv}] ${e.name}`, ref: e, dist: Math.hypot(e.x - p.x, e.y - p.y) });
    });
    (state.pets || []).forEach(pet => {
      if (pet.zoneId !== state.zoneId) return;
      list.push({ kind: 'pet', id: pet.uid, label: `🐾 ${pet.name}`, ref: pet, dist: Math.hypot(pet.x - p.x, pet.y - p.y) });
    });
    Object.entries(state.peers || {}).forEach(([pid, pr]) => {
      if (pr.zoneId === state.zoneId && Math.hypot(pr.x - p.x, pr.y - p.y) <= 900) {
        list.push({ kind: 'peer', id: pid, label: `👤 ${pr.name}`, ref: pr, dist: Math.hypot(pr.x - p.x, pr.y - p.y) });
      }
    });
    list.push({ kind: 'self', id: 'self', label: `🧑 ${p.name} (Bạn)`, ref: p, dist: 0 });
    return list.sort((a, b) => a.dist - b.dist);
  }

  function renderSpyglassHUD() {
    const box = document.getElementById('spyglass-hud');
    if (!box) return;
    const spy = state.spyglass;
    if (!spy || !spy.active) { box.classList.add('hidden'); return; }
    const list = collectSpyglassTargets();
    if (!list.length) { box.classList.add('hidden'); return; }
    let idx = list.findIndex(x => spy.target && x.id === spy.target.id);
    if (idx < 0) idx = 0;
    const tgt = list[idx];
    spy.target = tgt;
    const ref = tgt.ref;
    const gTag = (gid) => {
      const go = window.KNG.GENDERS && window.KNG.GENDERS[gid];
      return go ? `<span style="color:${go.color};font-weight:900">${go.symbol} ${go.name}</span>` : '';
    };
    let html = '';
    if (tgt.kind === 'wild') {
      const pref = window.KNG.ITEMS[ref.spec.preferredFood];
      const snareReq = window.KNG.getSnareRequirement ? window.KNG.getSnareRequirement(ref.spec) : { icon: '🪢', label: 'Bola' };
      const bestFood = window.KNG.Taming && window.KNG.Taming.getBestTamingFood ? window.KNG.Taming.getBestTamingFood(ref.spec) : null;
      const bestFoodIt = bestFood && window.KNG.ITEMS[bestFood.id];
      const hpPct = Math.round((ref.hp / Math.max(1, ref.maxHp)) * 100);
      const tPct = Math.round(((ref.torpor || 0) / Math.max(1, ref.maxTorpor || 100)) * 100);
      const spSpd = window.KNG.getSpeciesSpeeds ? window.KNG.getSpeciesSpeeds(ref.spec) : {};
      const spdTags = [`🏃 ${Math.round((spSpd.sprintMult || 1) * 100)}%`];
      if (ref.habitat === 'air' || ref.spec.habitat === 'air') spdTags.push(`🪽 ${Math.round((spSpd.flyMult || 1) * 100)}%`);
      if (ref.habitat === 'water' || (spSpd.waterMult && spSpd.waterMult > 1.2)) spdTags.push(`🌊 ${Math.round((spSpd.waterMult || 1) * 100)}%`);
      const fleeBadge = (ref.torporFleeing && !ref.sleeping) ? ' • <b style="color:#ffe28a">💫 Đang bỏ chạy</b>' : '';
      const _tmSpy = (window.KNG.Taming && window.KNG.Taming.getTameMethod) ? window.KNG.Taming.getTameMethod(ref.spec) : { id: 'knockout', icon: '💤', label: 'Bắn Xỉu Cho Ăn', hint: '' };
      html = `<div class="spy-head"><b>${ref.spec.icon || '🦖'} [Lv.${ref.lv}] ${escHtml(ref.name)}</b>${gTag(ref.gender)}<button class="pixel-btn danger" id="spy-close" style="padding:1px 5px">✕</button></div>
        <div class="spy-body">
          <span class="badge ${ref.habitat}">${ref.habitat.toUpperCase()}</span> ${ref.element ? window.KNG.ELEMENTS[ref.element].icon + ' ' + window.KNG.ELEMENTS[ref.element].name : 'Thường'} • ATK: <b>${ref.atk}</b> • SPD: <b>${Math.round(ref.spd || ref.spec.spd || 0)}</b> (${spdTags.join(' ')}) • Cách: <b>${Math.round(tgt.dist / 18)}m</b>${fleeBadge}
          <div class="spy-bar"><i style="width:${hpPct}%;background:#e84545"></i></div>
          HP: ${Math.round(ref.hp)}/${ref.maxHp} • Choáng: ${Math.round(ref.torpor || 0)}/${ref.maxTorpor || 100}
          <div class="spy-bar"><i style="width:${tPct}%;background:${ref.torporFleeing ? '#e879f9' : '#b86bff'}"></i></div>
          🎯 Cách thuần hóa: <b>${_tmSpy.icon} ${_tmSpy.label}</b> (Lv.${ref.spec.requiredLevel})<br>
          <span style="color:#fde68a">${escHtml(_tmSpy.hint)}</span><br>
          Ưa thích: <b>${pref ? pref.icon + ' ' + pref.name : ref.spec.preferredFood}</b> • ${snareReq.icon} Cỡ trói: <b>${snareReq.label}</b> • 🍽️ Nhanh nhất: <b>${bestFoodIt ? bestFoodIt.icon + ' ' + bestFoodIt.name + ' (' + bestFood.mult + 'x)' : '—'}</b>
        </div>`;
    } else if (tgt.kind === 'pet') {
      const hpPct = Math.round((ref.hp / Math.max(1, ref.maxHp)) * 100);
      const expPct = Math.round((ref.exp / Math.max(1, ref.maxExp)) * 100);
      html = `<div class="spy-head"><b>🐾 [Lv.${ref.lv}] ${escHtml(ref.name)}</b>${gTag(ref.gender)}<button class="pixel-btn danger" id="spy-close" style="padding:1px 5px">✕</button></div>
        <div class="spy-body">
          Chủ: <b>${escHtml(state.player.name)}</b> ${state.tribe ? `([${escHtml(state.tribe.tag)}])` : ''} • ${window.KNG.Taming.getBehaviorIcons(ref)}<br>
          <div class="spy-bar"><i style="width:${hpPct}%;background:#42c96b"></i></div>
          HP: ${Math.round(ref.hp)}/${ref.maxHp} • ATK: <b>${Math.round(ref.atk || 0)}</b> • SPD: <b>${Math.round(ref.spd || 0)}</b> • Đói: ${Math.round(ref.food || 100)}/100 • Imprint: <b>${ref.imprinted ? '20%' : '0%'}</b><br>
          <div class="spy-bar"><i style="width:${expPct}%;background:#b86bff"></i></div>
          Yên: <b>${ref.saddle ? 'Đã lắp' : 'Chưa lắp'}</b> • Lệnh: <b>${ref.moveMode || 'follow'} / ${ref.combatStance || 'neutral'}</b>
        </div>`;
    } else {
      const isSelf = tgt.kind === 'self';
      const hObj = window.KNG.HEROES.find(h => h.id === ref.heroId) || window.KNG.HEROES[0];
      const wObj = window.KNG.WEAPONS.find(w => w.id === ref.weaponId);
      const aObj = window.KNG.ARMORS.find(a => a.id === ref.armorId);
      const hpPct = Math.round(((ref.hp || 100) / Math.max(1, ref.maxHp || 100)) * 100);
      html = `<div class="spy-head"><b>${hObj.icon} [Lv.${ref.lv || 1}] ${escHtml(ref.name)}</b><button class="pixel-btn danger" id="spy-close" style="padding:1px 5px">✕</button></div>
        <div class="spy-body">
          Tướng: <b>${hObj.name}</b> ${escHtml(ref.tribeName || (isSelf && state.tribe ? '[' + state.tribe.tag + '] ' + state.tribe.name : ''))}
          <div class="spy-bar"><i style="width:${hpPct}%;background:#3b9eff"></i></div>
          HP: ${Math.round(ref.hp || 100)}/${ref.maxHp || 100}<br>
          Vũ khí: <b>${wObj ? wObj.icon + ' ' + wObj.name : '—'}</b> • Giáp: <b>${aObj ? aObj.icon + ' ' + aObj.name : 'Không'}</b>
          ${!isSelf ? `<div style="margin-top:4px"><button class="pixel-btn gold" id="spy-trade">🤝 Mời Giao Dịch</button></div>` : ''}
        </div>`;
    }
    html += `<div class="spy-nav">
        <button class="pixel-btn" id="spy-prev">◀ Trước</button>
        <small>${idx + 1}/${list.length} (Click / Tab)</small>
        <button class="pixel-btn" id="spy-next">Tiếp ▶</button>
      </div>
      <div class="spy-pills">${list.slice(0, 8).map((it, i) => `<button class="spy-pill ${i === idx ? 'active' : ''}" data-spyi="${i}">${escHtml(it.label.slice(0, 14))}</button>`).join('')}</div>`;
    box.classList.remove('hidden');
    box.innerHTML = html;
    box.querySelector('#spy-close').onclick = () => { state.spyglass = null; box.classList.add('hidden'); };
    box.querySelector('#spy-prev').onclick = () => { spy.target = list[(idx - 1 + list.length) % list.length]; renderSpyglassHUD(); };
    box.querySelector('#spy-next').onclick = () => { spy.target = list[(idx + 1) % list.length]; renderSpyglassHUD(); };
    box.querySelectorAll('[data-spyi]').forEach(b => b.onclick = () => { pinSpyglassTarget(list[Number(b.dataset.spyi)]); });
    const tr = box.querySelector('#spy-trade');
    if (tr) tr.onclick = () => inviteTrade(tgt.id, ref);
  }

  function pinSpyglassTarget(tgt) {
    if (!tgt || !tgt.ref) return;
    state.pinnedTarget = { kind: tgt.kind, id: tgt.id, ref: tgt.ref };
    // Auto-hide Spyglass overlay & restore weapon immediately so player can attack!
    state.spyglass = null;
    const sb = document.getElementById('spyglass-hud'); if (sb) sb.classList.add('hidden');
    state.camZoom = 1.0;
    if (tgt.kind === 'wild' && tgt.ref.creatureId) updateBestiary(tgt.ref.creatureId, 'seen', tgt.ref.element);
    toast(`🎯 Đã ghim mục tiêu: ${tgt.label} (đã tắt kính để tấn công ngay!)`, 'good');
    renderPinnedTargetHUD();
  }

  let _lastStatusBarKey = '';
  let _statusBarBound = false;
  let _statusBarCacheList = [];
  function collectHudStatusEffects() {
    if (!state || !state.player) return [];
    const list = [];
    const p = state.player;
    const subj = (state.mounted && state.activePet) ? state.activePet : p;
    const pushFx = (id, icon, cls, name, desc, sec, stacks) => {
      list.push({ id, icon, cls, name, desc, sec: sec > 0 ? Math.ceil(sec) : 0, stacks: stacks > 1 ? stacks : 0 });
    };
    // 1. 6 DoTs on subject
    const se = (subj && subj.statusEffects) || {};
    const dotDefs = window.KNG.DOT_DEFS || {};
    Object.keys(se).forEach(k => {
      const stObj = se[k];
      const def = dotDefs[k];
      if (!stObj || !def) return;
      const cls = (k === 'poison' || k === 'acid') ? 'is-debuff-purple' : 'is-debuff';
      pushFx('dot_' + k, def.icon || '☠', cls, def.name || k, 'Sát thương duy trì', stObj.timer || 0, stObj.stacks || 1);
    });
    if (subj && subj.slowTimer > 0) pushFx('slow', '🐌', 'is-debuff-purple', 'Chậm', 'Giảm tốc di chuyển', subj.slowTimer, 0);
    if (subj && subj.stunTimer > 0) pushFx('stun', '💫', 'is-debuff', 'Choáng', 'Bị khống chế', subj.stunTimer, 0);
    if (p.staExhausted) pushFx('exh', '😮‍💨', 'is-debuff', 'Kiệt sức', 'Chờ hồi thể lực 15%', 0, 0);
    const pCurW = (window.KNG.Taming && window.KNG.Taming.getInvWeight) ? window.KNG.Taming.getInvWeight(state.inv) : 0;
    const pMaxW = (window.KNG.Taming && window.KNG.Taming.getPlayerMaxWeight) ? window.KNG.Taming.getPlayerMaxWeight(p) : 100;
    if (pMaxW > 0 && pCurW > pMaxW * 0.90) pushFx('overw', '⚖', 'is-debuff', 'Quá tải', `${Math.round(pCurW)}/${Math.round(pMaxW)}kg`, 0, 0);
    if ((p.food || 0) <= (p.maxFood || 100) * 0.15) pushFx('hungry', '🍖', 'is-debuff', 'Đói', 'Cần ăn để hồi máu', 0, 0);
    if (state.zoneId === 'snow_peaks' && (p.coldResist || 0) < 50 && !(p.armorTraits && p.armorTraits.frostImmune)) {
      pushFx('cold', '🥶', 'is-debuff-purple', 'Giá lạnh', 'Cần Giáp Lông/lửa ấm', 0, 0);
    }
    const sb = (subj && subj._v222) || {};
    if (sb.armorShred && sb.armorShred.t > 0) pushFx('shred', '💔', 'is-debuff-purple', 'Phá giáp', 'Tăng ST nhận vào', sb.armorShred.t, 0);
    if (sb.marked && sb.marked.t > 0) pushFx('marked', '🎯', 'is-debuff', 'Đánh dấu', '+15% ST nhận vào', sb.marked.t, 0);
    if (sb.atkDebuff && sb.atkDebuff.t > 0) pushFx('weak', '📉', 'is-debuff-purple', 'Giảm ATK', 'Đòn đánh suy yếu', sb.atkDebuff.t, 0);
    // 2. Buffs
    if (sb.atkBuff && sb.atkBuff.t > 0) pushFx('atk', '⚔', 'is-buff-gold', 'Tăng ATK', `+${Math.round(sb.atkBuff.val * 100)}% ST`, sb.atkBuff.t, 0);
    if (subj && subj.frenzyTimer > 0) pushFx('frenzy', '🔥', 'is-buff-gold', 'Cuồng nộ', 'Tăng ATK & tốc đánh', subj.frenzyTimer, 0);
    if ((p.speedBuff || 0) > 0 || (subj && subj.alarmBoostTimer > 0)) {
      pushFx('spd', '💨', 'is-buff', 'Tăng tốc', 'Chạy nhanh hơn', Math.max(p.speedBuff || 0, (subj && subj.alarmBoostTimer) || 0), 0);
    }
    if (sb.atkSpdBuff && sb.atkSpdBuff.t > 0) pushFx('aspd', '⚡', 'is-buff-gold', 'Tốc đánh', `+${Math.round(sb.atkSpdBuff.val * 100)}% tốc đánh`, sb.atkSpdBuff.t, 0);
    if ((sb.drBuff && sb.drBuff.t > 0) || (subj && subj._armorFormDr > 0)) pushFx('dr', '🛡', 'is-buff', 'Giảm ST', 'Tăng chống chịu', (sb.drBuff && sb.drBuff.t) || 0, 0);
    if ((p.respawnShield || 0) > 0 || (p.shield || 0) > 0 || (sb.shield && sb.shieldTimer > 0)) {
      pushFx('shd', '💠', 'is-buff-gold', 'Khiên bảo vệ', 'Hấp thụ/miễn ST', Math.max(p.respawnShield || 0, sb.shieldTimer || 0), 0);
    }
    if ((Array.isArray(p.hotList) && p.hotList.length > 0) || (sb.hot && sb.hot.t > 0)) {
      pushFx('hot', '💚', 'is-buff', 'Hồi máu', 'Phục hồi HP liên tục', (sb.hot && sb.hot.t) || 0, 0);
    }
    if (sb.stealthTimer > 0) pushFx('stl', '👁', 'is-buff', 'Tàng hình', 'Đòn kế cường hóa', sb.stealthTimer, 0);
    if (sb.thorns && sb.thorns.t > 0) pushFx('thn', '🌵', 'is-buff-gold', 'Phản ST', 'Phản đòn cận chiến', sb.thorns.t, 0);
    if (state.tameAuraTimer > 0 || state.tameBoostTimer > 0) {
      pushFx('aura', '✨', 'is-buff-gold', 'Hào quang', 'Tăng thuần hóa/chiến đấu', Math.max(state.tameAuraTimer || 0, state.tameBoostTimer || 0), 0);
    }
    if (state.flareTimer > 0) {
      pushFx('flare', '🎆', 'is-buff-gold', 'Pháo Sáng', 'Chiếu sáng & lộ sinh vật', state.flareTimer, 0);
    }
    if (state.wellRestedUntil && state.wellRestedUntil > Date.now()) {
      pushFx('rest', '⛺', 'is-buff', 'Nghỉ ngơi', 'Tăng EXP nhận được', (state.wellRestedUntil - Date.now()) / 1000, 0);
    }
    if (subj && subj.mateBoost) pushFx('mate', '💕', 'is-buff', 'Cặp đôi', '+ATK & giảm ST', 0, 0);
    if (subj && subj._packAtkBonus > 0) pushFx('pack', '🐺', 'is-buff-gold', 'Bầy đàn', `+${Math.round(subj._packAtkBonus * 100)}% ATK`, 0, 0);
    return list;
  }

  function updateStatusBarHUD() {
    const bar = document.getElementById('hud-status-bar');
    if (!bar) return;
    if (!_statusBarBound) {
      _statusBarBound = true;
      bar.addEventListener('click', (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest('.hs-chip') : null;
        if (!btn) return;
        const idx = btn.dataset.hsIdx;
        if (idx === 'more') {
          const rest = _statusBarCacheList.slice(Number(btn.dataset.hsFrom) || 5).map(x => `${x.icon} ${x.name}${x.sec ? ' (' + x.sec + 's)' : ''}`).join(' • ');
          if (rest) toast(rest, 'info');
          return;
        }
        const fx = _statusBarCacheList[Number(idx)];
        if (fx) toast(`${fx.icon} ${fx.name}${fx.stacks ? ' x' + fx.stacks : ''}${fx.sec ? ' (' + fx.sec + 's)' : ''} — ${fx.desc}`, fx.cls.includes('debuff') ? 'bad' : 'good');
      });
    }
    const items = collectHudStatusEffects();
    _statusBarCacheList = items;
    if (!items.length) {
      if (_lastStatusBarKey !== '') {
        _lastStatusBarKey = '';
        bar.classList.add('hidden');
        bar.innerHTML = '';
      }
      return;
    }
    const isMobile = isTouchUI() || (typeof window !== 'undefined' && window.innerWidth <= 900);
    const maxShow = isMobile ? 5 : 10;
    const key = (isMobile ? 'M|' : 'D|') + items.map(x => `${x.id}:${x.sec}:${x.stacks}`).join(',');
    if (key === _lastStatusBarKey) return;
    _lastStatusBarKey = key;
    const shown = items.slice(0, maxShow);
    const extra = items.length - shown.length;
    bar.innerHTML = shown.map((x, i) =>
      `<button type="button" class="hs-chip ${x.cls}" data-hs-idx="${i}" title="${escHtml(x.name + (x.sec ? ' (' + x.sec + 's)' : '') + ': ' + x.desc)}">${x.icon}${x.stacks ? `<span class="hs-stk">x${x.stacks}</span>` : ''}${x.sec ? `<span class="hs-sec">${x.sec}s</span>` : ''}</button>`
    ).join('') + (extra > 0 ? `<button type="button" class="hs-chip hs-more" data-hs-idx="more" data-hs-from="${maxShow}">+${extra}</button>` : '');
    bar.classList.remove('hidden');
  }

  function renderPinnedTargetHUD() {
    const box = document.getElementById('pinned-target-hud');
    if (!box) return;
    const pt = state.pinnedTarget;
    if (!pt || !pt.ref) { box.classList.add('hidden'); return; }
    const ref = pt.ref;
    if (ref.dead || Math.hypot((ref.x || 0) - state.player.x, (ref.y || 0) - state.player.y) > 1400) {
      state.pinnedTarget = null; box.classList.add('hidden'); return;
    }
    const gObj = ref.gender && window.KNG.GENDERS && window.KNG.GENDERS[ref.gender];
    const hpPct = Math.max(0, Math.min(100, Math.round(((ref.hp || 0) / Math.max(1, ref.maxHp || 1)) * 100)));
    const tPct = ref.maxTorpor ? Math.max(0, Math.min(100, Math.round(((ref.torpor || 0) / ref.maxTorpor) * 100))) : 0;
    const dotIcons = ref.statusEffects ? Object.entries(ref.statusEffects).map(([k, v]) => {
      const df = window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[k];
      return df ? `<span style="color:${df.color}">${df.icon}${v.stacks > 1 ? v.stacks : ''}</span>` : '';
    }).join(' ') : '';
    box.classList.remove('hidden');
    box.innerHTML = `<div class="pin-row">
      <span><b>[Lv.${ref.lv || 1}]</b> ${gObj ? `<span style="color:${gObj.color}">${gObj.symbol}</span> ` : ''}${escHtml(ref.name)}</span>
      <button class="pin-close" id="pin-close-btn">✕</button>
    </div>
    <div class="pin-bar"><i style="width:${hpPct}%;background:${pt.kind==='pet'?'#42e88a':pt.kind==='peer'?'#3b9eff':'#e84545'}"></i></div>
    ${pt.kind === 'wild' && ref.torpor > 0 ? `<div class="pin-bar"><i style="width:${tPct}%;background:#b86bff"></i></div>` : ''}
    <div class="pin-sub"><span>HP ${Math.round(ref.hp || 0)}/${ref.maxHp || 1} (${hpPct}%)${pt.kind==='wild'&&ref.tameEff!==undefined?` • HQ:${ref.tameEff}%`:''}</span><span>${dotIcons}</span></div>`;
    const cb = box.querySelector('#pin-close-btn');
    if (cb) cb.onclick = () => { state.pinnedTarget = null; box.classList.add('hidden'); };
  }

  function cycleSpyglassTarget() {
    if (!state.spyglass || !state.spyglass.active) return;
    const list = collectSpyglassTargets();
    if (!list.length) return;
    const curIdx = list.findIndex(x => state.spyglass.target && x.id === state.spyglass.target.id);
    state.spyglass.target = list[(curIdx + 1) % list.length];
    renderSpyglassHUD();
  }

  function selectSpyglassAtWorld(wx, wy) {
    const list = collectSpyglassTargets();
    const R = window.KNG.Render;
    let best = null, bestScore = Infinity;
    list.forEach(it => {
      const sp = (it.ref && (it.ref.spec || (it.ref.creatureId && window.KNG.CREATURE_MAP[it.ref.creatureId]))) || null;
      const touchR = (R && typeof R.getCreatureTouchRadius === 'function' && (it.kind === 'wild' || it.kind === 'pet'))
        ? R.getCreatureTouchRadius(it.ref, sp)
        : 28;
      // +25% expanded mobile touch hitbox so small/fast creatures are easy to tap
      const hitR = Math.round(Math.max(46, touchR + 24) * 1.25);
      const d = Math.hypot(it.ref.x - wx, it.ref.y - wy);
      if (d <= hitR && d < bestScore) { bestScore = d; best = it; }
    });
    if (best) { pinSpyglassTarget(best); return true; }
    return false;
  }

  function useSpyglass() {
    if ((state.inv.spyglass || 0) <= 0) { toast('Cần Ống Nhòm (Spyglass)!', 'bad'); return; }
    if (state.spyglass && state.spyglass.active) {
      state.spyglass = null;
      document.getElementById('spyglass-hud').classList.add('hidden');
      return;
    }
    state.spyglass = { active: true, target: null };
    renderSpyglassHUD();
    toast('🔭 Chế độ Ống Nhòm: Click/Chạm hoặc bấm [◀]/[▶] (Tab) để đổi mục tiêu!', 'info');
  }

  function useGrapplingHook() {
    if ((state.inv.grappling_hook || 0) <= 0) { toast('Cần Dây Móc Leo Vách (Grappling Hook)!', 'bad'); return; }
    const p = state.player, zone = window.KNG.ZONES[state.zoneId]; if (!zone) return;
    const np = clampToPlayable(zone, p.x + Math.cos(p.aimAngle) * 200, p.y + Math.sin(p.aimAngle) * 200);
    state.fx.push({ line: true, x: p.x, y: p.y, tx: np.x, ty: np.y, color: '#ffe680', lineW: 3, life: 0.28, maxLife: 0.28 });
    p.x = np.x; p.y = np.y;
    toast('🪝 Đã phóng dây móc vượt địa hình!', 'info');
  }

  function useSmokeBomb() {
    if ((state.inv.smoke_bomb || 0) <= 0) { toast('Hết Bom Khói!', 'bad'); return; }
    state.inv.smoke_bomb -= 1;
    state.smokeTimer = 5;
    toast('💨 Bom khói kích hoạt! Quái mất mục tiêu 5s.', 'good');
  }

  function toggleGrab() {
    if (!state.mounted || !state.activePet || state.activePet.habitat !== 'air' || !state.flying) {
      toast('Cần đang bay trên Thú Bay (F) để quắp thú nhỏ!', 'bad'); return;
    }
    if (state.grabbedEntity) {
      state.grabbedEntity.x = state.player.x; state.grabbedEntity.y = state.player.y + 18;
      toast(`Đã thả ${state.grabbedEntity.name}!`, 'info'); state.grabbedEntity = null; return;
    }
    const tgt = state.entities.find(e => !e.dead && e.spec.grabbable && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 95);
    if (!tgt) { toast('Không có thú nhỏ (grabbable) ngay dưới chân!', 'info'); return; }
    state.grabbedEntity = tgt;
    toast(`🦅 Đã quắp ${tgt.name}! Đưa về Cổng Bẫy & bấm G để thả.`, 'good');
  }

  function switchWeapon() {
    if (state.ownedWeapons.length <= 1) return;
    const idx = state.ownedWeapons.indexOf(state.player.weaponId);
    state.player.weaponId = state.ownedWeapons[(idx + 1) % state.ownedWeapons.length];
    const w = getWeapon(); toast(`Đổi vũ khí: ${w.icon} ${w.name}`, 'info'); updateHUD();
  }

  // ===== v1.8.9: BULLETPROOF DISMOUNT (16-dir scan, auto-land, swim in water, NEVER returns false!) =====
  function dismountCreature() {
    if (!state || !state.mounted) return;
    const pet = state.activePet;
    state.mounted = false;
    state.flying = false;
    state.grabbedEntity = null;
    state.ignoreMountCollisionTimer = 0.6;
    state.mountLockUntil = performance.now() + 260;
    const z = window.KNG.ZONES[state.zoneId];
    if (pet) {
      if (_p1 && _p1.PetStateGuards) _p1.PetStateGuards.lockAnchorOnDismount(pet);
      else { pet.anchorX = pet.x; pet.anchorY = pet.y; pet.stayIdleSec = 0; pet.resting = false; }
      pet.moving = false;
      let placed = false;
      const radii = [44, 72, 104, 136];
      const pureAquaPet = isPureAquaticSpecies(window.KNG.CREATURE_MAP[pet.creatureId] || pet);
      if (pureAquaPet && z && state.terrain && state.terrain.findNearestDryShore) {
        // Keep Pure Aquatic pet safely in water & place player on nearby dry shore if close!
        const shore = state.terrain.findNearestDryShore(pet.x, pet.y, 140);
        if (shore) {
          state.player.x = shore.x; state.player.y = shore.y;
          state.swimming = false; state.diving = false;
          placed = true;
        }
      }
      if (z && !placed) {
        for (let r = 0; r < radii.length && !placed; r++) {
          const rad = radii[r];
          for (let i = 0; i < 16; i++) {
            const ang = (i * Math.PI) / 8;
            const tx = pet.x + Math.cos(ang) * rad;
            const ty = pet.y + Math.sin(ang) * rad;
            if (isInWater(z, tx, ty)) {
              state.player.x = tx; state.player.y = ty;
              state.swimming = true;
              placed = true; break;
            }
            const safe = resolveFreePosition(z, tx, ty, { flying: false, canClimb: false });
            if (safe && Math.hypot(safe.x - tx, safe.y - ty) < 22) {
              state.player.x = safe.x; state.player.y = safe.y;
              placed = true; break;
            }
          }
        }
      }
      if (!placed) {
        state.player.x = pet.x + 28;
        state.player.y = pet.y + 12;
      }
    }
    toast('Đã xuống thú.', 'info');
    updateHUD();
  }
  window.KNG.dismountCreature = dismountCreature;

  function toggleMount() {
    if (state.mounted) {
      dismountCreature();
      return true;
    }
    if (!state.activePet) { toast('Chưa có thú thuần hóa!', 'bad'); return false; }
    const now = performance.now();
    if (now < (state.mountLockUntil || 0)) return false;
    const mspChk = window.KNG.CREATURE_MAP[state.activePet.creatureId];
    if (window.KNG.canSpeciesRide && !window.KNG.canSpeciesRide(mspChk, state.activePet)) {
      toast('Loài này quá nhỏ để cưỡi!', 'bad'); return false;
    }
    if (!state.activePet.saddle) {
      const res = window.KNG.Taming.equipSaddle(state.activePet, state);
      toast(res.msg, res.ok ? 'good' : 'bad'); if (!res.ok) return false;
    }
    state.mountLockUntil = now + 350;
    state.mounted = true;
    if (_p1 && _p1.PetStateGuards) _p1.PetStateGuards.wakePet(state.activePet);
    else { state.activePet.resting = false; state.activePet.sleeping = false; state.activePet.isSleeping = false; state.activePet.stayIdleSec = 0; }
    state.activePet.zoneId = state.zoneId;
    state.player.x = state.activePet.x; state.player.y = state.activePet.y;
    state.activePet.dir = state.player.dir || 'right';
    state.activePet.faceX = state.player.faceX || 1;
    state.activePet.moving = false;
    advanceTutorial(3);
    toast(`🐎 Đang cưỡi ${state.activePet.name}!`, 'info'); updateHUD();
    return true;
  }

  // ===== v1.8.9: RELEASE TO WILD (UNCLAIM) WITH CONFIRMATION DIALOG =====
  function releasePetToWild(pet) {
    if (!pet || !state) return false;
    if (state.mounted && state.activePet && state.activePet.uid === pet.uid) {
      dismountCreature();
    }
    const sp = window.KNG.CREATURE_MAP[pet.creatureId] || {};
    const returnItems = {};
    Object.entries(pet.inv || {}).forEach(([k, q]) => { if (q > 0) returnItems[k] = (returnItems[k] || 0) + q; });
    if (pet.saddle) {
      const sadItem = typeof pet.saddle === 'string' && window.KNG.ITEMS[pet.saddle]
        ? pet.saddle
        : (sp.habitat === 'air' ? 'saddle_air' : sp.habitat === 'water' ? 'saddle_water' : 'saddle_land');
      const sadKey = window.KNG.ITEMS[sadItem] ? sadItem : 'saddle_land';
      returnItems[sadKey] = (returnItems[sadKey] || 0) + 1;
    }
    const overflow = {};
    const pMaxW = window.KNG.Taming ? window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus : 9999;
    Object.entries(returnItems).forEach(([id, q]) => {
      const res = window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.safeMoveItemStack
        ? window.KNG.ArkHudOverhaul.safeMoveItemStack({ [id]: q }, state.inv, id, 'all', { targetMaxWeight: pMaxW })
        : { moved: q, remaining: 0 };
      if (res.remaining > 0) overflow[id] = res.remaining;
    });
    if (Object.keys(overflow).length > 0) {
      if (!Array.isArray(state.droppedItems)) state.droppedItems = [];
      state.droppedItems.push({
        id: 'relbag_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        zoneId: state.zoneId,
        x: Math.round(state.player.x + 18), y: Math.round(state.player.y + 8),
        items: overflow,
        expiresAt: Date.now() + 300000
      });
    }
    const rx = pet.x || state.player.x + 48;
    const ry = pet.y || state.player.y + 12;
    const rz = pet.zoneId || state.zoneId;
    state.pets = (state.pets || []).filter(x => x !== pet);
    if (state.activePet && state.activePet.uid === pet.uid) state.activePet = null;
    if (rz === state.zoneId) {
      if (!Array.isArray(state.entities)) state.entities = [];
      state.entities.push({
        id: 'wild_rel_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        creatureId: pet.creatureId, spec: sp, name: sp.name || pet.name,
        habitat: sp.habitat || 'land', diet: sp.diet || 'carn', mecha: !!sp.mecha,
        lv: pet.lv || 1, hp: Math.max(1, Math.round(pet.hp || pet.maxHp || 100)), maxHp: pet.maxHp || 100,
        atk: pet.atk || sp.atk || 10, spd: pet.spd || sp.spd || 100,
        torpor: 0, maxTorpor: Math.round(80 + (pet.lv || 1) * 4),
        element: pet.element || null, gender: pet.gender || 'male',
        temperament: window.KNG.getTemperament ? window.KNG.getTemperament(sp) : 'predator_smart',
        isTamed: false, ownerId: null, dead: false, sleeping: false, hackable: false,
        x: rx, y: ry, dir: pet.dir || 'right', faceX: 1, scale: pet.scale || 1,
        wanderT: 1, wx: 0, wy: 0, atkCd: 0
      });
    }
    toast(`🕊 Đã thả ${pet.name} [Lv.${pet.lv}] về tự nhiên! Yên & đồ đã chuyển về Balo.`, 'good');
    saveGame(true); updateHUD();
    return true;
  }

  function confirmReleasePetToWild(pet) {
    if (!pet) return;
    const old = document.getElementById('release-confirm-overlay'); if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'release-confirm-overlay';
    ov.innerHTML = `<div class="release-confirm-card">
      <h3>🕊 Thả Về Tự Nhiên</h3>
      <p>Bạn có chắc muốn thả <b>${escHtml(pet.name)} - Lv.${pet.lv}</b> về tự nhiên không?<br>Thú sẽ rời khỏi Bộ Tộc của bạn (Yên cưỡi và đồ trong túi thú sẽ tự động chuyển về Balo của bạn).</p>
      <div class="release-confirm-btns">
        <button type="button" class="pixel-btn danger" id="rel-confirm-yes">Xác Nhận Thả</button>
        <button type="button" class="pixel-btn" id="rel-confirm-no">Hủy</button>
      </div>
    </div>`;
    document.body.appendChild(ov);
    ov.querySelector('#rel-confirm-no').onclick = () => ov.remove();
    ov.querySelector('#rel-confirm-yes').onclick = () => {
      ov.remove();
      releasePetToWild(pet);
      if (currentModal === 'pet_detail' || currentModal === 'pets') {
        if (currentModal === 'pet_detail') closeModal();
        else openModal('pets');
      }
    };
  }
  window.KNG.releasePetToWild = releasePetToWild;
  window.KNG.confirmReleasePetToWild = confirmReleasePetToWild;

  function toggleFly() {
    const zone = window.KNG.ZONES[state.zoneId];
    if (!state.mounted || !state.activePet || state.activePet.habitat !== 'air') {
      toast('Cần cưỡi Thú Bay có Yên Bay để cất cánh!', 'bad'); return;
    }
    if (!state.flying && zone && zone.isCave) {
      toast('Không thể cất cánh bay trong Hang Động ngầm!', 'bad'); return;
    }
    state.flying = !state.flying;
    if (!state.flying) {
      state.grabbedEntity = null;
      if (zone) {
        const safe = resolveFreePosition(zone, state.player.x, state.player.y, { flying: false, canClimb: false });
        state.player.x = safe.x; state.player.y = safe.y;
      }
    }
    toast(state.flying ? '🪽 Đã cất cánh! (G: Quắp thú nhỏ)' : 'Đã hạ cánh an toàn.', 'info'); updateHUD();
  }

  function summonBoss(bossId, difficulty) {
    const spec = window.KNG.BOSSES[bossId]; if (!spec) return false;
    if ((state.entities || []).some(e => e && !e.dead && e.isBoss)) {
      toast('⚠️ Khu vực này đang có Siêu Boss sống! Hãy hạ gục trước khi triệu hồi tiếp.', 'bad');
      return false;
    }
    const zNow = window.KNG.ZONES[state.zoneId];
    if (isPureAquaticSpecies(spec)) {
      const aqChk = validateAquaticDeploy(spec, zNow, state.player.x, state.player.y);
      if (!aqChk.ok) {
        toast(aqChk.msg, 'bad');
        return false;
      }
    }
    const diff = (window.KNG.V250 && window.KNG.V250.getBossDifficulty)
      ? window.KNG.V250.getBossDifficulty(difficulty || 'beta')
      : { id: 'beta', label: 'Trung Bình (Beta)', short: 'Trung Bình', icon: '🟡', hpMult: 1, atkMult: 1, skillCdMult: 1, atkCdMult: 1, goldMult: 2, expMult: 1 };
    const extraPeers = Object.values(state.peers || {}).filter(pr => pr && pr.zoneId === state.zoneId).length;
    const scaledHp = Math.round(spec.hp * diff.hpMult * (1 + extraPeers * 0.35));
    const scaledAtk = Math.round(spec.atk * diff.atkMult);
    const ent = {
      id: 'boss_' + Date.now(), spec, creatureId: spec.id, name: spec.name,
      title: `${diff.icon} ${diff.short || diff.label} • ${spec.title || 'Siêu Boss'}`,
      bossDifficulty: diff.id, bossDiffCfg: diff,
      bossSkillCdMult: diff.skillCdMult || 1, bossAtkCdMult: diff.atkCdMult || 1,
      habitat: spec.habitat || (spec.shape === 'bird' ? 'air' : (spec.shape === 'aqua' || spec.shape === 'kraken') ? 'water' : 'land'),
      underwaterOnly: !!spec.underwaterOnly,
      mecha: !!spec.mecha, element: spec.elem, isBoss: true, isBaby: false, gender: 'none', temperament: 'apex_relentless',
      lv: spec.lv, hp: scaledHp, maxHp: scaledHp, atk: scaledAtk, spd: spec.spd, coopPeers: extraPeers,
      x: state.player.x + 120, y: state.player.y - 120, prevX: state.player.x + 120, prevY: state.player.y - 120,
      faceX: -1, dir: 'left', seed: 1, scale: spec.scale,
      hitFlash: 0, lungeT: 0, roarT: 0.7, eatT: 0, bossSkillCd: 3.5 * (diff.skillCdMult || 1), statusEffects: {},
      torpor: 0, emp: 0, damageContributors: {}, provoked: 20, fleeTimer: 0, atkCd: 1, dead: false
    };
    if (spec.underwaterOnly && !state.diving && canDiveAt(zNow, state.player.x, state.player.y)) state.diving = true;
    state.entities.push(ent); state.activeBoss = ent; state.bossDelayHp = ent.maxHp;
    state.camShake = 0.45;
    if (window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.vibrate) window.KNG.ArkSurvivalV220.vibrate('boss');
    state.fx.push({ kind: 'roar', x: ent.x, y: ent.y, r: 280, color: spec.accent || '#ff644a', life: 0.7, maxLife: 0.7 });
    const coopNote = extraPeers > 0 ? ` (Co-op +${extraPeers * 35}% máu)` : '';
    toast(`⚠️ SIÊU BOSS XUẤT HIỆN: ${diff.icon} ${spec.name} [${diff.label}]${coopNote}!`, 'bad');
    logChat(`[SỰ KIỆN] Siêu Boss ${spec.name} [${diff.label} • ${scaledHp.toLocaleString('vi-VN')} HP / ${scaledAtk} ATK] thức tỉnh${coopNote}!`, 'sys');
    return true;
  }

  function spawnSupplyDrop(minRarIdx) {
    const z = window.KNG.ZONES[state.zoneId]; if (!z || z.isCave || z.id === 'camp') return;
    const rar = rollRarity(minRarIdx !== undefined ? minRarIdx : 2); // Rare, Epic or Legendary!
    const sm = getMargin(z) + 60;
    const x = sm + Math.random() * Math.max(100, z.width - sm * 2), y = sm + Math.random() * Math.max(100, z.height - sm * 2);
    state.supplyDrop = { zoneId: z.id, x, y, color: rar.color, rarityId: rar.id, rarityName: rar.name, opened: false };
    toast(`🛸 Hòm Tiếp Tế Quang Tử [${rar.name}] vừa đáp xuống ${z.name}!`, 'info');
    logChat(`[Tiếp tế] Hòm Quang Tử [${rar.name}] xuất hiện tại (${Math.round(x)}, ${Math.round(y)})!`, 'sys');
  }

  function applyIncomingDamageToPlayerOrMount(rawDmg, col, attackerRef) {
    const p = state.player;
    if (isPlayerImmune()) return;
    const bmAtkMult = (state.worldEvent && state.worldEvent.type === 'blood_moon' && state.worldEvent.endsAt > state.time) ? 1.15 : 1.0;
    rawDmg = Math.max(1, rawDmg * bmAtkMult * getWorldRates().wildDmg);
    if (state.mounted && state.activePet && state.activePet.hp > 0) {
      const mt = state.activePet;
      const mDmg = computeArkMitigatedPetDmg(mt, rawDmg, { imprintRiderBonus: !!mt.imprinted });
      if (mDmg > 0) { mt.hp -= mDmg; mt.hitFlash = 0.12; mt.lastDamagedAt = state.time; }
      if (attackerRef) {
        mt.lastAttacker = { ref: attackerRef, at: state.time }; state.lastPetAttacker = { ref: attackerRef, at: state.time };
        if (window.KNG.ArkCreatureSkillsV222) window.KNG.ArkCreatureSkillsV222.handleThornsReflect(mt, attackerRef, mDmg, state, getSkillV222Api());
      }
      floater(p.x, p.y - 42, `-${mDmg} 🐾`, col || '#ff8e72');
      if (mt.hp <= 0) {
        killTamedPetPermanently(mt, 'tử trận khi cưỡi');
      }
      return;
    }
    wearEquippedArmor(rawDmg);
    let dmg = computeArkMitigatedPlayerDmg(rawDmg);
    if (p.shield > 0) { const ab = Math.min(p.shield, dmg); p.shield -= ab; dmg -= ab; }
    if (dmg > 0) { p.hp -= dmg; p.hitFlash = 0.12; p.lastDamagedAt = state.time; state.playerHurtTimer = 6; }
    if (attackerRef) {
      state.lastPlayerAttacker = { ref: attackerRef, at: state.time };
      if (window.KNG.ArkCreatureSkillsV222) window.KNG.ArkCreatureSkillsV222.handleThornsReflect(p, attackerRef, dmg, state, getSkillV222Api());
    }
    spawnParticles(p.x, p.y - 10, 'dot', 4, '#ff4757');
    floater(p.x, p.y - 36, '-' + dmg, col || '#ff5e5e');
    if (p.hp <= 0) triggerDeathRespawn();
  }

  function triggerDeathRespawn() {
    if (state.gmGodMode) { cleansePlayerStatuses({ refill: true, shield: 0 }); return; }
    if (state.respawnTimer > 0) return;
    cleansePlayerStatuses({ refill: false, shield: 0 });
    state.lastDeath = { zoneId: state.zoneId, x: Math.round(state.player.x), y: Math.round(state.player.y), at: Date.now() };
    const wCfg = getWorldSettings();
    let droppedBagCount = 0;
    if (!wCfg.keepInvOnDeath && state.inv && typeof state.inv === 'object') {
      const entries = Object.entries(state.inv).filter(([, q]) => q > 0);
      if (entries.length > 0) {
        if (!Array.isArray(state.droppedItems)) state.droppedItems = [];
        const bagItems = {};
        entries.forEach(([k, q]) => { bagItems[k] = q; droppedBagCount += q; });
        state.droppedItems.push({
          id: 'dbag_' + Date.now() + '_' + Math.floor(Math.random() * 999),
          zoneId: state.zoneId,
          x: Math.round(state.player.x),
          y: Math.round(state.player.y),
          items: bagItems,
          isDeathBag: true,
          expiresAt: Date.now() + 600000
        });
        state.inv = {};
        toast(`💀 Túi đồ (${droppedBagCount} vật phẩm) đã rơi tại (${Math.round(state.player.x)}, ${Math.round(state.player.y)}) — có cột sáng đánh dấu!`, 'bad');
        logChat(`[Sinh tồn] ${state.player.name} đánh rơi túi đồ tại ${state.zoneId} (${Math.round(state.player.x)}, ${Math.round(state.player.y)}).`, 'sys');
      }
    }
    if (window.KNG.ArkRespawnV212 && typeof window.KNG.ArkRespawnV212.openDeathSelector === 'function') {
      window.KNG.ArkRespawnV212.openDeathSelector({ state, enterZone, cleansePlayerStatuses, collidesAt, toast, logChat });
      return;
    }
    const awNow = window.KNG.ActiveWorld;
    const isSingleInstant = wCfg.instantRespawn || !awNow || awNow.mode === 'single' || (awNow.mode !== 'multi_host' && awNow.mode !== 'multi_join');
    if (isSingleInstant) {
      state.respawnTimer = 0;
      const ov = document.getElementById('respawn-overlay');
      if (ov) ov.classList.add('hidden');
      cleansePlayerStatuses({ refill: true, shield: 3.0 });
      state.player.food = Math.max(75, state.player.food);
      const dest = state.bedSpawn || { zoneId: 'camp', x: 1400, y: 1465 };
      enterZone(dest.zoneId, dest.x, dest.y, { isRespawn: true });
      toast('⚡ Đã hồi sinh tức thì (0s)! Miễn nhiễm sát thương 3s.', 'good');
      logChat(`[Sinh tồn] ${state.player.name} gục ngã — hồi sinh tức thì${wCfg.keepInvOnDeath ? ', giữ nguyên 100% đồ' : ', đã rơi túi đồ tại nơi ngã xuống'}.`, 'sys');
      return;
    }
    state.respawnTimer = 5;
    document.getElementById('respawn-overlay').classList.remove('hidden');
    document.getElementById('respawn-sec').textContent = '5';
    logChat(`[Sinh tồn] ${state.player.name} gục ngã — hồi sinh sau 5s${wCfg.keepInvOnDeath ? ' (giữ nguyên 100% đồ)' : ' (đã rơi túi đồ)'}.`, 'sys');
  }

  function findPriorityWildTarget() {
    let best = null, bestD = Infinity;
    const T = window.KNG.Taming;
    (state.entities || []).forEach(e => {
      if (e.dead || e.isBoss) return;
      const ed = getEdgeDistToPlayer(e, e.spec);
      const isPassiveReady = !e.isElite && !(e.provoked > 0) && !e.sleeping && !e.hackable && !e.isBaby && !e.submitting &&
        ed <= 120 && T && T.getTameMethod && T.getTameMethod(e.spec).id === 'passive';
      if (!e.sleeping && !e.hackable && !e.isBaby && !e.submitting && !isPassiveReady) return;
      if (ed <= MAX_INTERACT_DIST && ed < bestD) { bestD = ed; best = e; }
    });
    return best;
  }

  function isTouchUI() {
    if (typeof document !== 'undefined' && document.body && document.body.classList.contains('force-touch')) return true;
    try { return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (_) { return false; }
  }

  function setInteractBtnState(icon, label, active) {
    const btn = document.getElementById('btn-interact');
    if (!btn) return;
    btn.classList.toggle('is-idle', !active);
    const ic = document.getElementById('interact-icon');
    const lb = document.getElementById('interact-label');
    if (ic) ic.textContent = icon || '✋';
    if (lb) lb.textContent = label || (isTouchUI() ? 'Dùng' : 'E');
  }

  // ===== v1.6.8: Edge-to-Edge Smart Interact Priority (Bag/Egg > Chest/Station > KO Wild > Tamed Pet) =====
  function findBestInteractTarget() {
    if (!state || !state.player) return null;
    const p = state.player;
    const zoneNow = window.KNG.ZONES[state.zoneId];
    const aim = p.aimAngle || 0;
    const cands = [];
    const pushCand = (kind, ref, x, y, interactRadius, prioOffset, icon, label, maxDist) => {
      const centerD = Math.hypot(x - p.x, y - p.y);
      const edgeDist = Math.max(0, centerD - (interactRadius || 0));
      if (edgeDist > (maxDist || MAX_INTERACT_DIST)) return;
      let da = Math.atan2(y - p.y, x - p.x) - aim;
      while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
      const facingMod = Math.abs(da) <= 1.13 ? -28 : (Math.abs(da) >= 2.0 ? 35 : 0);
      cands.push({ kind, ref, icon, label, edgeDist, score: edgeDist + facingMod + prioOffset });
    };

    // Priority 1 (-18): Ground Dropped Loot Bags, Corpses with Saddle/Items & Wild Eggs
    (state.droppedItems || []).forEach(b => {
      if (b && b.zoneId === state.zoneId) pushCand('drop', b, b.x, b.y, 18, -18, '🎒', 'Lục Túi', 80);
    });
    (state.corpses || []).forEach(c => {
      if (c && c.zoneId === state.zoneId && c.inv && Object.values(c.inv).some(v => v > 0)) {
        pushCand('corpse', c, c.x, c.y, 24, -18, '🎒', 'Lục Xác', 88);
      }
    });
    (state.eggs || []).forEach((eg, idx) => {
      if (eg && eg.zoneId === state.zoneId) pushCand('egg', { eg, idx }, eg.x, eg.y, 14, -18, '🥚', 'Nhặt Trứng', 72);
    });

    // Priority 1.5 (-17): Mảnh đá vụn nhặt tay chuẩn ARK (ưu tiên ngay sau đồ rơi / trứng)
    if (!state.diving) {
      (state.props || []).forEach(pr => {
        if (pr && pr.kind === 'loose_stone' && pr.hp > 0) {
          pushCand('loose_stone', pr, pr.x, pr.y, 16, -17, '🪨', 'Nhặt Đá', 68);
        }
      });
    }

    // Priority 1.8 (-16): Tế Đàn Boss (sáng nút E trên Mobile & PC)
    (window.KNG.SEAL_GATES || []).forEach(gate => {
      if (gate && gate.zoneId === state.zoneId) {
        pushCand('seal_gate', gate, gate.x, gate.y, 26, -16, '⛩️', 'Tế Đàn', 100);
      }
    });

    // Priority 2 (-15): Chests, Supply Drops, Structures (Vault/Forge/Incubator/Waypoint), Campfire/Workbench, Dummy
    (state.entities || []).forEach(e => {
      if (e.isDummy && !e.dead) pushCand('dummy', e, e.x, e.y, 20, -15, '🎯', 'Bù Nhìn', 82);
    });
    if (state.supplyDrop && state.supplyDrop.zoneId === state.zoneId && !state.supplyDrop.opened) {
      pushCand('supply', state.supplyDrop, state.supplyDrop.x, state.supplyDrop.y, 26, -15, '🛸', 'Tiếp Tế', 74);
    }
    (state.chests || []).forEach(ch => {
      if (ch.zoneId === state.zoneId && !ch.opened) pushCand('chest', ch, ch.x, ch.y, 20, -15, '📦', 'Mở Rương', 70);
    });
    (state.builds[state.zoneId] || []).forEach(b => {
      if (b.type === 'campfire') pushCand('build', b, b.x, b.y, 22, -15, '🔥', 'Lửa Trại', 76);
      else if (b.type === 'field_smelter') pushCand('build', b, b.x, b.y, 26, -15, '🔥', 'Lò Nung', 80);
      else if (b.type === 'field_workbench') pushCand('build', b, b.x, b.y, 28, -15, '⚒️', 'Bàn Chế Tạo', 80);
      else if (b.type === 'field_mortar') pushCand('build', b, b.x, b.y, 24, -15, '⚗️', 'Cối Chày', 76);
      else if (b.type === 'workbench') pushCand('build', b, b.x, b.y, 24, -15, '⚒', 'Bàn Rèn', 76);
      else if (b.type === 'field_bed') pushCand('build', b, b.x, b.y, 26, -15, '🛏️', 'Giường', 76);
      else if (b.type === 'field_chest') pushCand('build', b, b.x, b.y, 24, -15, '📦', 'Rương', 76);
      else if (b.type === 'standing_torch') pushCand('build', b, b.x, b.y, 18, -15, '🔥', b.lit === false ? 'Thắp Đuốc' : 'Tắt Đuốc', 70);
      else if (b.type === 'spike_wall') pushCand('build', b, b.x, b.y, 24, -15, '🪵', 'Tháo Rào', 68);
    });
    if (zoneNow) {
      const stList = (state.diving ? zoneNow.underwaterStructures : zoneNow.structures) || [];
      stList.forEach(st => {
        if (!st.interact) return;
        const ST_IC = {
          waypoint: '🌀', vault: '📦', incubator: '🥚', bio_hatchery: '🧬',
          cryo_depot: '❄️', kraken_altar: '🔱', smelter: '🔥',
          craft_workbench: '⚒️', craft_alchemy: '⚗️', mecha_foundry: '⚡',
          enhance: '✨', campfire: '🔥', camp: '⛺', heroes: '⚔️',
          teleporter: '🌀', beacon_tower: '🗼', ruin_crate: '📦', shop: '🏪'
        };
        const ST_LB = {
          waypoint: 'Cổng', vault: 'Mở Rương', incubator: 'Lò Ấp', bio_hatchery: 'Lò Ấp',
          cryo_depot: 'Kho Cryo', kraken_altar: 'Tế Đàn', smelter: 'Lò Nung',
          craft_workbench: 'Chế Tạo', craft_alchemy: 'Giả Kim', mecha_foundry: 'Xưởng Aether',
          enhance: 'Nâng Chỉ Số', campfire: 'Nấu Ăn', camp: 'Lều Chỉ Huy', heroes: 'Đổi Tướng',
          teleporter: 'Dịch Chuyển', beacon_tower: 'Tháp Radar', ruin_crate: 'Hòm Đồ', shop: 'Cửa Hàng'
        };
        const ic = ST_IC[st.interact] || '⚒';
        const lb = ST_LB[st.interact] || 'Tương Tác';
        pushCand('structure', st, st.x, st.y, 34, -15, ic, lb, 85);
      });
    }

    // Priority 3 (-10): KO / Sleeping / EMP / Baby Wild Creatures
    const pWild = findPriorityWildTarget();
    if (pWild) {
      let ic = pWild.submitting ? '👑' : (pWild.sleeping ? '💤' : (pWild.hackable ? '⚡' : '🍼'));
      let lb = pWild.submitting ? 'Thu Phục (E)' : (pWild.sleeping ? 'Thuần Hóa' : (pWild.hackable ? 'Giải Mã' : 'Nhận Nuôi'));
      if (!pWild.sleeping && !pWild.hackable && !pWild.submitting && !pWild.isBaby && window.KNG.Taming && window.KNG.Taming.getTameMethod && window.KNG.Taming.getTameMethod(pWild.spec).id === 'passive') {
        ic = '🧺';
        lb = 'Cho ăn thuần (E)';
      } else if (pWild.isBaby && !pWild.sleeping && !pWild.hackable && !pWild.submitting) {
        const hasParent = !!(window.KNG.Taming && window.KNG.Taming.hasLivingBabyParent && window.KNG.Taming.hasLivingBabyParent(pWild, state));
        ic = hasParent ? '🍖' : '🍼';
        lb = hasParent ? 'Cho Ăn' : 'Nhận Nuôi';
      }
      pushCand('wild', pWild, pWild.x, pWild.y, getBodyRadius(pWild, pWild.spec), -10, ic, lb, MAX_INTERACT_DIST);
    }

    // Priority 4 (0): Tamed Pets
    (state.pets || []).forEach(pt => {
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0) return;
      if (state.mounted && state.activePet && state.activePet.uid === pt.uid) return;
      const nsp = window.KNG.CREATURE_MAP[pt.creatureId];
      const canRide = !!(window.KNG.canSpeciesRide && window.KNG.canSpeciesRide(nsp, pt) && pt.saddle);
      const shortNm = (pt.name || '').slice(0, 10);
      pushCand('pet', pt, pt.x, pt.y, getBodyRadius(pt, nsp), 0, canRide ? '🐎' : '📦', canRide ? `Cưỡi ${shortNm}` : `Kho ${shortNm}`, MAX_INTERACT_DIST);
    });

    if (!cands.length) return null;
    cands.sort((a, b) => a.score - b.score);
    return cands[0];
  }
  window.KNG.findBestInteractTarget = findBestInteractTarget;

  function updateInteractCandidate() {
    if (state.respawnTimer > 0) {
      state.interactCandidate = null;
      setInteractBtnState('✋', 'E', false);
      return;
    }
    if (state.mounted && state.activePet) {
      state.interactCandidate = state.activePet;
      setInteractBtnState('🐎', 'Xuống', true);
      return;
    }
    const best = findBestInteractTarget();
    if (best) {
      state.interactCandidate = best.kind === 'pet' || best.kind === 'wild' || best.kind === 'dummy' ? best.ref : null;
      setInteractBtnState(best.icon, best.label, true);
      return;
    }
    state.interactCandidate = null;
    setInteractBtnState('✋', 'E', false);
  }

  function interactE() {
    // ABSOLUTE PRIORITY: if mounted, pressing E ALWAYS dismounts first!
    if (state.mounted && state.activePet) { dismountCreature(); return; }
    const p = state.player, zone = window.KNG.ZONES[state.zoneId];
    const best = findBestInteractTarget();
    if (best) {
      if (best.kind === 'drop') { pickupNearestDrop(); return; }
      if (best.kind === 'loose_stone') { pickupLooseStone(best.ref); return; }
      if (best.kind === 'corpse') {
        const c = best.ref;
        let recovered = 0;
        Object.entries(c.inv || {}).forEach(([k, q]) => {
          if (q > 0) { addItem(k, q); recovered += q; }
        });
        c.inv = {};
        if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawn('collect-burst', c.x, c.y, { scale: 0.9, palette: 'gold' });
        toast(`🎒 Đã thu hồi ${recovered} vật phẩm (gồm Yên cưỡi) từ xác ${c.name}!`, 'good');
        saveGame(true); updateHUD(); return;
      }
      if (best.kind === 'dummy') { openModal('dummy', best.ref); return; }
      if (best.kind === 'wild') {
        if (window.KNG.Taming.interactWild(best.ref, state, {
          toast, floater, addTamedPet, closeModal,
          openDinoInv: (ent) => openModal('dino_inv', ent)
        })) return;
      }
      if (best.kind === 'egg') {
        const i = state.eggs.indexOf(best.ref.eg);
        if (i >= 0) {
          const eg = state.eggs[i];
          const sp = window.KNG.CREATURE_MAP[eg.creatureId];
          state.eggs.splice(i, 1);
          let angered = 0;
          (state.entities || []).forEach(e => {
            if (e.dead || e.sleeping || e.hackable || e.submitting || e.creatureId !== eg.creatureId) return;
            if (Math.hypot(e.x - eg.x, e.y - eg.y) <= 480) {
              e.provoked = Math.max(e.provoked || 0, 20); e.alertT = 2.0; e.aiTarget = { ref: p, kind: 'player' }; angered++;
              floater(e.x, e.y - 42, '❗ BẢO VỆ Ổ TRỨNG!', '#ff4a4a');
            }
          });
          if (eg.fertilized === false) {
            const itemId = eg.itemId || (window.KNG.Taming.getEggItemId ? window.KNG.Taming.getEggItemId(sp) : 'egg_small');
            addItem(itemId, 1);
            const itName = (window.KNG.ITEMS[itemId] && window.KNG.ITEMS[itemId].name) || 'Trứng';
            toast(`🥚 Đã nhặt ${itName} (Ăn / Nấu Kibble)!${angered ? ` ⚠️ ${angered} thú nổi giận!` : ''}`, angered ? 'bad' : 'good');
          } else {
            const timers = window.KNG.Taming.getBreedingTimers ? window.KNG.Taming.getBreedingTimers(sp) : { incubateSec: 60 };
            const incLv = (state.campLevels && state.campLevels.incubator) || 1;
            const bioLv = (state.campLevels && state.campLevels.bio_hatchery) || 1;
            const nearFire = (state.builds[state.zoneId] || []).some(b => (b.type === 'campfire' || (b.type === 'standing_torch' && b.lit !== false)) && Math.hypot(b.x - p.x, b.y - p.y) < 160);
            const breedAccel = (state.worldEvent && state.worldEvent.type === 'breeding_season' && state.worldEvent.endsAt > state.time) ? 0.35 : 0;
            const accel = 1 + (incLv - 1) * 0.1 + (bioLv - 1) * 0.15 + (nearFire ? 0.25 : 0) + breedAccel;
            const hatchMs = Math.max(6000, Math.round((timers.incubateSec * 1000) / Math.min(3.0, accel)));
            const lv = eg.eggLevel || (sp && sp.lvMin) || 1;
            const nowEgg = Date.now();
            state.incubating.push({
              creatureId: eg.creatureId,
              eggLevel: lv,
              element: eg.element || null,
              inheritedStats: eg.inheritedStats || null,
              inheritedMutations: eg.inheritedMutations || null,
              mutated: !!eg.mutated,
              startedAt: nowEgg,
              totalMs: hatchMs,
              endsAt: nowEgg + hatchMs
            });
            saveGame(true);
            toast(`🥚 Đã nhặt Trứng Đã Thụ Tinh ${sp ? sp.name : ''} [Lv.${lv}] (${Math.round(hatchMs / 1000)}s)!${angered ? ` ⚠️ ${angered} thú truy đuổi!` : ''}`, angered ? 'bad' : 'good');
          }
          return;
        }
      }
      if (best.kind === 'pet') {
        const nearPet = best.ref;
        const nsp = window.KNG.CREATURE_MAP[nearPet.creatureId];
        if (window.KNG.canSpeciesRide && window.KNG.canSpeciesRide(nsp, nearPet) && nearPet.saddle) {
          state.activePet = nearPet;
          toggleMount();
        } else {
          openModal('pet_detail', nearPet);
        }
        return;
      }
      if (best.kind === 'supply') {
        const sd = best.ref; sd.opened = true;
        const rw = window.KNG.WEAPONS[Math.floor(Math.random() * window.KNG.WEAPONS.length)];
        if (!state.ownedWeapons.includes(rw.id)) state.ownedWeapons.push(rw.id);
        state.weaponRarities[rw.id] = sd.rarityId;
        addItem('element_crystal', 4); addItem('energy_core', 1); addItem('kibble', 2); addItem('alloy', 6);
        progressQuest('supply', 1);
        toast(`🛸 Mở Hòm Tiếp Tế [${sd.rarityName}]: ${rw.icon} ${rw.name} + Nguyên liệu hiếm!`, 'good');
        if (state.worldEvent && state.worldEvent.type === 'supply_surge' && (state.worldEvent.remainingDrops || 0) > 0) {
          state.worldEvent.remainingDrops -= 1;
          spawnSupplyDrop(3);
        }
        saveGame(true); return;
      }
      if (best.kind === 'seal_gate') { openModal('seal_gate', best.ref); return; }
      if (best.kind === 'structure') {
        const st = best.ref;
        if (st.interact === 'kraken_altar') {
          openModal('seal_gate', {
            id: 'altar_leviathan', zoneId: state.zoneId, name: 'Tế Đàn Thủy Thần Leviathan',
            seals: ['seal_hai'], requireTribute: true, bossId: 'boss_leviathan'
          });
          return;
        }
        if (st.interact === 'waypoint') {
          if (!state.activatedWaypoints) state.activatedWaypoints = {};
          if (!state.activatedWaypoints[st.wpId]) {
            state.activatedWaypoints[st.wpId] = true;
            spawnParticles(st.x, st.y - 44, 'dot', 14, '#2ae8ff');
            state.fx.push({ kind: 'roar', x: st.x, y: st.y, r: 120, color: '#2ae8ff', life: 0.45, maxLife: 0.45 });
            toast(`🗼 Đã kích hoạt ${st.label}! Mở khóa Dịch chuyển 2 chiều.`, 'good');
            saveGame(true);
          }
          openModal('beacon_tower'); return;
        }
        if (st.interact === 'ruin_crate') {
          if (!state.ruinCrateCd) state.ruinCrateCd = {};
          const now = Date.now(), cdEnd = state.ruinCrateCd[st.ruinId] || 0;
          if (cdEnd > now) { toast(`⏳ Hòm Linh Kiện đang hồi lại (${Math.ceil((cdEnd - now) / 1000)}s).`, 'info'); return; }
          state.ruinCrateCd[st.ruinId] = now + 300000;
          addItem('alloy', 6); addItem('chip', 3); addItem('kibble', 2); addItem('tranq_dart', 8); addItem('element_crystal', 3);
          spawnParticles(st.x + 26, st.y - 4, 'dot', 10, '#ffd866');
          toast('📦 Lục soát Trạm Bỏ Hoang: +6 Hợp Kim, +3 Chip, +2 Kibble, +8 Đạn Mê, +3 Pha Lê!', 'good');
          saveGame(true); return;
        }
        openModal(st.interact); return;
      }
      if (best.kind === 'build') {
        const b = best.ref;
        if (b.type === 'field_bed') {
          state.bedSpawn = { zoneId: state.zoneId, x: Math.round(b.x), y: Math.round(b.y) };
          p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.15));
          toast('🛏️ Đã lưu điểm hồi sinh tại Giường Dã Chiến & hồi nhẹ máu!', 'good');
          saveGame(true); updateHUD(); return;
        }
        if (b.type === 'field_chest' && window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.openFieldChestModal) {
          window.KNG.ArkSurvivalV220.openFieldChestModal(b, state, { saveGame, toast, updateHUD }); return;
        }
        if (b.type === 'standing_torch') {
          b.lit = (b.lit === false);
          toast(b.lit ? '🔥 Đã thắp sáng Đuốc Đứng!' : '💨 Đã tắt Đuốc Đứng.', 'info');
          saveGame(true); return;
        }
        if (b.type === 'spike_wall' && window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.dismantleBuild) {
          window.KNG.ArkSurvivalV220.dismantleBuild(b, state, { addItem, saveGame, toast, updateHUD }); return;
        }
        if (b.type === 'field_smelter') { openModal('smelter', { fieldBuild: b }); return; }
        if (b.type === 'field_workbench') { openModal('craft_workbench', { fieldBuild: b }); return; }
        if (b.type === 'field_mortar') { openModal('craft_alchemy', { fieldBuild: b }); return; }
        openModal(b.type === 'campfire' ? 'campfire' : 'craft_workbench'); return;
      }
      if (best.kind === 'chest') {
        const ch = best.ref;
        ch.opened = true; state.openedChests[ch.key] = Date.now() + CHEST_RESPAWN_MS;
        const gold = ch.tier === 'gold' ? 400 : ch.tier === 'silver' ? 220 : 120;
        p.gold += gold; addItem('element_crystal', ch.tier === 'gold' ? 4 : 2); addItem('alloy', ch.tier === 'gold' ? 4 : 1);
        if (ch.tribute) addItem('boss_tribute', ch.tribute);
        let msg = `Rương ${ch.tier.toUpperCase()}: +${gold}G`;
        if (ch.seal) { addItem(ch.seal, 1); msg += ` + ${window.KNG.ITEMS[ch.seal].icon} ${window.KNG.ITEMS[ch.seal].name}`; }
        msg += ' (hồi lại sau 15 phút)';
        toast(msg, 'good'); progressQuest('chest', 1); progressQuest('supply', 1); advanceTutorial(4); saveGame(true); return;
      }
    }
    for (const gate of window.KNG.SEAL_GATES) {
      if (gate.zoneId === state.zoneId && Math.hypot(gate.x - p.x, gate.y - p.y) < 95) { openModal('seal_gate', gate); return; }
    }
    for (const e of state.entities) {
      if (!e.dead && getEdgeDistToPlayer(e, e.spec) <= MAX_INTERACT_DIST) {
        if (window.KNG.Taming.interactWild(e, state, {
          toast, floater, addTamedPet, closeModal,
          openDinoInv: (ent) => openModal('dino_inv', ent)
        })) return;
      }
    }
    for (const pt of (zone.portals || [])) {
      if (Math.hypot(pt.x - p.x, pt.y - p.y) < 75) { enterZone(pt.target, pt.tx, pt.ty, { isPortal: true }); return; }
    }
    if (harvestNearby(88, 22)) return;
    toast('Không có mục tiêu tương tác ở gần.', 'info');
  }

  let lastTamingTargetRef = null;
  function updateLiveStatsPane() {
    if (!state || !currentModal) return;
    const body = document.getElementById('modal-content');
    if (!body) return;
    if (currentModal === 'dino_inv' && lastTamingTargetRef) {
      const ent = lastTamingTargetRef;
      const hpCur = Math.round(ent.hp || 0), hpMax = Math.max(1, Math.round(ent.maxHp || 100));
      const tpCur = Math.round(ent.torpor || 0), tpMax = Math.max(1, Math.round(ent.maxTorpor || 100));
      const fdCur = Math.round(ent.food === undefined ? 50 : ent.food), fdMax = Math.max(1, Math.round(ent.maxFood || 100));
      const prog = Math.max(0, Math.min(100, Math.round(ent.tameProg || 0)));
      const te = Math.max(0, Math.min(100, Math.round(ent.tameEff || 100)));
      const bonusLv = Math.floor((ent.lv || 1) * 0.5 * (te / 100));
      const map = {
        tame_hp: [`${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100))],
        tame_torpor: [`${tpCur}/${tpMax}`, Math.min(100, Math.round(tpCur / tpMax * 100))],
        tame_food: [`${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100))],
        tame_prog: [`${prog}%`, prog],
        tame_te: [`${te}% → +${bonusLv} Cấp`, te]
      };
      Object.entries(map).forEach(([k, [txt, pct]]) => {
        const tEl = body.querySelector(`[data-live-stat="${k}"]`); if (tEl && tEl.textContent !== txt) tEl.textContent = txt;
        const fEl = body.querySelector(`[data-live-fill="${k}"]`); if (fEl) fEl.style.width = `${pct}%`;
      });
      return;
    }
    if (currentModal === 'pet_detail' && lastPetDetailRef) {
      const pet = lastPetDetailRef;
      const sp = (window.KNG.CREATURE_MAP || {})[pet.creatureId] || {};
      const isAqua = !!(window.KNG.isSpeciesAquaticOrSemi ? window.KNG.isSpeciesAquaticOrSemi(sp) : sp.habitat === 'water');
      const hpCur = Math.round(pet.hp || 0), hpMax = Math.max(1, Math.round(pet.maxHp || 100));
      const staCur = Math.round(pet.sta || 0), staMax = Math.max(1, Math.round(pet.maxSta || 100));
      const oxyCur = Math.round(pet.oxy === undefined ? (pet.maxOxy || 100) : pet.oxy), oxyMax = Math.max(1, Math.round(pet.maxOxy || 100));
      const fdCur = Math.round(pet.food === undefined ? (pet.maxFood || 100) : pet.food), fdMax = Math.max(1, Math.round(pet.maxFood || 100));
      const tpCur = Math.round(pet.torpor || 0), tpMax = Math.max(1, Math.round(pet.maxTorpor || 100));
      const map = {
        pet_hp: [`${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100))],
        pet_sta: [`${staCur}/${staMax}`, Math.min(100, Math.round(staCur / staMax * 100))],
        pet_oxy: [isAqua ? '∞ Thủy Sinh' : `${oxyCur}/${oxyMax}`, isAqua ? 100 : Math.min(100, Math.round(oxyCur / oxyMax * 100))],
        pet_food: [`${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100))],
        pet_torpor: [`${tpCur}/${tpMax}`, Math.min(100, Math.round(tpCur / tpMax * 100))]
      };
      Object.entries(map).forEach(([k, [txt, pct]]) => {
        const tEl = body.querySelector(`[data-live-stat="${k}"]`); if (tEl && tEl.textContent !== txt) tEl.textContent = txt;
        const fEl = body.querySelector(`[data-live-fill="${k}"]`); if (fEl) fEl.style.width = `${pct}%`;
      });
      return;
    }
    if (currentModal === 'bio_hatchery') {
      const now = Date.now();
      (state.incubating || []).forEach((eg, i) => {
        const remMs = Math.max(0, (eg.endsAt || 0) - now);
        const remSec = Math.ceil(remMs / 1000);
        const totalMs = Math.max(1000, eg.totalMs || (eg.startedAt ? (eg.endsAt - eg.startedAt) : 60000));
        const pct = Math.max(0, Math.min(100, Math.round(((totalMs - remMs) / totalMs) * 100)));
        const remEl = body.querySelector(`[data-egg-rem="${i}"]`);
        if (remEl) {
          const nextTxt = remSec > 0 ? `Còn ${remSec}s (${pct}%)` : 'Sẵn sàng nở!';
          if (remEl.textContent !== nextTxt) remEl.textContent = nextTxt;
          remEl.classList.toggle('is-ready', remSec <= 0);
        }
        const barEl = body.querySelector(`[data-egg-bar="${i}"]`);
        if (barEl) barEl.style.width = `${pct}%`;
        const btnEl = body.querySelector(`[data-ht="${i}"]`);
        if (btnEl) {
          const shouldDis = remSec > 0;
          if (btnEl.disabled !== shouldDis) btnEl.disabled = shouldDis;
        }
      });
      return;
    }
    if (currentModal !== 'bag') return;
    const p = state.player || {};
    const curW = window.KNG.Taming ? window.KNG.Taming.getInvWeight(state.inv) : 0;
    const wMax = Math.max(1, (window.KNG.Taming ? window.KNG.Taming.getPlayerMaxWeight(p) : 100) + getBestiaryBonuses().weightBonus);
    const atkPct = 100 + ((p.stats && p.stats.atk) || 0) * 5;
    const spdPct = Math.min(175, Math.round(100 + ((p.stats && p.stats.spd) || 0) * 1.5));
    const craftPct = (100 + ((p.stats && p.stats.craft) || 0) * 10).toFixed(1);
    const fortVal = ((p.stats && p.stats.fort) || 0) * 2;
    const hpCur = Math.round(p.hp || 0), hpMax = Math.max(1, Math.round(p.maxHp || 100));
    const staCur = Math.round(p.sta || 0), staMax = Math.max(1, Math.round(p.maxSta || 100));
    const oxyCur = Math.round(p.oxy === undefined ? (p.maxOxy || 100) : p.oxy), oxyMax = Math.max(1, Math.round(p.maxOxy || 100));
    const fdCur = Math.round(p.food || 0), fdMax = Math.max(1, Math.round(p.maxFood || 100));
    const torpCur = Math.round(p.torpor || 0);
    const isMaxLv = (p.lv || 1) >= getPlayerMaxLevel();
    const expCur = Math.round(p.exp || 0), expMax = Math.max(1, Math.round(p.maxExp || 100));

    const vals = {
      xp: [isMaxLv ? 'XP TỐI ĐA (MAX)' : `XP ${expCur}/${expMax}`, isMaxLv ? 100 : Math.min(100, Math.round(expCur / expMax * 100))],
      hp: [`${hpCur}/${hpMax}`, Math.min(100, Math.round(hpCur / hpMax * 100))],
      sta: [`${staCur}/${staMax}`, Math.min(100, Math.round(staCur / staMax * 100))],
      oxy: [`${oxyCur}/${oxyMax}`, Math.min(100, Math.round(oxyCur / oxyMax * 100))],
      food: [`${fdCur}/${fdMax}`, Math.min(100, Math.round(fdCur / fdMax * 100))],
      weight: [`${curW}/${wMax} kg`, Math.min(100, Math.round(curW / wMax * 100))],
      atk: [`${atkPct}% (${p.atk || 10} ST)`, Math.min(100, Math.round(atkPct / 3))],
      spd: [`${spdPct}%`, Math.min(100, Math.round((spdPct / 175) * 100))],
      craft: [`${craftPct}%`, Math.min(100, Math.round(Number(craftPct) / 3))],
      torpor: [`${torpCur}/100 (Bền ${fortVal})`, Math.min(100, torpCur)]
    };
    Object.entries(vals).forEach(([k, [txt, pct]]) => {
      const tEl = body.querySelector(`[data-live-stat="${k}"]`);
      if (tEl && tEl.textContent !== txt) tEl.textContent = txt;
      const fEl = body.querySelector(`[data-live-fill="${k}"]`);
      if (fEl) fEl.style.width = `${pct}%`;
    });
    const ptsEl = body.querySelector('[data-live-stat="pts"]');
    if (ptsEl) ptsEl.textContent = String(p.statPts || 0);
    const fdRow = body.querySelector('[data-stat-row="food"]');
    if (fdRow) fdRow.classList.toggle('is-starving', fdCur <= 0);
  }

  const WHISTLE_RADIAL_SLICES = [
    { id: 'attack_aim', icon: '🎯', title: 'Đánh Mục Tiêu', desc: 'Chạm thú để hội đồng', color: '#ef4444' },
    { id: 'rally',      icon: '🚩', title: 'Tập Kết',       desc: 'Cắm cờ trên bản đồ',  color: '#22c55e' },
    { id: 'follow',     icon: '🐾', title: 'Đi Theo',       desc: 'Toàn đàn bám theo chủ', color: '#14b8a6' },
    { id: 'stay',       icon: '✋', title: 'Đứng Yên',      desc: 'Cả đàn đứng tại chỗ',  color: '#f59e0b' },
    { id: 'passive',    icon: '🕊️', title: 'Thụ Động',      desc: 'Ngừng đánh hoàn toàn', color: '#38bdf8' },
    { id: 'neutral',    icon: '🛡️', title: 'Trung Lập',     desc: 'Phản công bảo vệ chủ', color: '#3b82f6' },
    { id: 'aggressive', icon: '🔥', title: 'Chủ Động',      desc: 'Tự săn kẻ địch gần',   color: '#f97316' },
    { id: 'groups',     icon: '⚙️', title: 'Nhóm Còi',      desc: 'Mở bảng quản lý còi',  color: '#94a3b8' }
  ];
  let _wrMode = 'click';
  let _wrActiveIdx = -1;
  let _wrHoldTimer = null;
  let _wrKeyHoldTimer = null;
  let _wrKeyHeldOpen = false;
  let _wrPointerId = null;
  let _wrTouchId = null;

  function openGroupWhistleModal() {
    openModal('whistle');
  }
  function isWhistleRadialOpen() {
    const ov = document.getElementById('whistle-radial-overlay');
    return !!(ov && !ov.classList.contains('hidden'));
  }
  function setWhistleRadialHighlight(idx) {
    _wrActiveIdx = idx;
    const ov = document.getElementById('whistle-radial-overlay');
    if (!ov) return;
    ov.querySelectorAll('.wr-slice, .wr-label').forEach(el => {
      el.classList.toggle('is-active', Number(el.dataset.wrIdx) === idx);
    });
    const ic = document.getElementById('wr-center-icon');
    const tt = document.getElementById('wr-center-title');
    const ds = document.getElementById('wr-center-desc');
    const sl = idx >= 0 ? WHISTLE_RADIAL_SLICES[idx] : null;
    if (ic) ic.textContent = sl ? sl.icon : '📣';
    if (tt) tt.textContent = sl ? sl.title : 'CÒI ĐÀN THÚ';
    if (ds) ds.textContent = sl ? sl.desc : 'Chạm để hủy';
  }
  function openWhistleRadial(mode) {
    const ov = document.getElementById('whistle-radial-overlay');
    if (!ov) { openGroupWhistleModal(); return; }
    _wrMode = mode === 'hold' ? 'hold' : 'click';
    setWhistleRadialHighlight(-1);
    ov.classList.remove('hidden');
    syncSinglePauseUI();
  }
  function closeWhistleRadial() {
    const ov = document.getElementById('whistle-radial-overlay');
    if (ov) ov.classList.add('hidden');
    _wrActiveIdx = -1;
    _wrPointerId = null;
    _wrTouchId = null;
    if (_wrHoldTimer) { clearTimeout(_wrHoldTimer); _wrHoldTimer = null; }
  }
  function pickWhistleRadialSliceAt(clientX, clientY) {
    const wheel = document.getElementById('whistle-radial-wheel');
    if (!wheel) return -1;
    const r = wheel.getBoundingClientRect();
    const dx = clientX - (r.left + r.width / 2);
    const dy = clientY - (r.top + r.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist <= r.width * 0.17) return -1;
    let deg = Math.atan2(dy, dx) * 180 / Math.PI;
    deg = (deg + 112.5 + 360) % 360;
    return Math.floor(deg / 45) % 8;
  }
  function executeWhistleRadialSlice(idx) {
    const sl = WHISTLE_RADIAL_SLICES[idx];
    closeWhistleRadial();
    if (!sl || !state || !state.player) return;
    const p = state.player;
    const T = window.KNG.Taming;
    const petsHere = (state.pets || []).filter(pt => pt.zoneId === state.zoneId && pt.hp > 0);
    const listening = petsHere.filter(pt => !pt.ignoreWhistles && Math.hypot(pt.x - p.x, pt.y - p.y) <= WHISTLE_HEARING_RANGE);
    const wave = (col) => state.fx.push({ kind: 'whistle_wave', x: p.x, y: p.y, r: 220, color: col || sl.color, life: 0.45, maxLife: 0.45 });
    const clearLock = () => {
      state.whistleTarget = null;
      listening.forEach(pt => { pt.whistleTarget = null; pt.aiTarget = null; pt.combatTarget = null; });
    };
    if (window.KNG.Audio) window.KNG.Audio.play('ui');
    if (sl.id === 'attack_aim') { startWhistleAim('attack'); return; }
    if (sl.id === 'rally') { startWhistleAim('rally'); return; }
    if (sl.id === 'groups') { openGroupWhistleModal(); return; }
    if (sl.id === 'follow') {
      clearLock();
      const n = T ? T.whistleFollowAll(listening, state.zoneId, p.x, p.y) : listening.length;
      listening.forEach(pt => { pt.moveMode = 'follow'; pt.resting = false; pt.whistleTarget = null; pt.aiTarget = null; pt.combatTarget = null; });
      wave(sl.color);
      toast(`🐾 Toàn đàn: Đi Theo! (${n} thú)`, 'good');
    } else if (sl.id === 'stay') {
      clearLock();
      listening.forEach(pt => { pt.moveMode = 'stay'; pt.anchorX = pt.x; pt.anchorY = pt.y; pt.resting = false; pt.rallyMove = false; });
      wave(sl.color);
      toast(`✋ Toàn đàn: Đứng Yên! (${listening.length} thú)`, 'info');
    } else if (sl.id === 'passive') {
      clearLock();
      if (T) T.whistleStopPassive(listening, state.zoneId, p.x, p.y);
      listening.forEach(pt => { pt.combatStance = 'passive'; pt.stance = 'passive'; pt.behavior = 'passive'; pt._v185ManualStance = true; pt.whistleTarget = null; pt.aiTarget = null; pt.combatTarget = null; });
      wave(sl.color);
      toast(`🕊️ Toàn đàn: Thụ Động & ngừng đánh! (${listening.length} thú)`, 'info');
    } else if (sl.id === 'neutral') {
      listening.forEach(pt => { pt.combatStance = 'neutral'; pt.stance = 'neutral'; pt.behavior = 'neutral'; pt._v185ManualStance = true; pt.resting = false; });
      wave(sl.color);
      toast(`🛡️ Toàn đàn: Trung Lập! (${listening.length} thú)`, 'good');
    } else if (sl.id === 'aggressive') {
      listening.forEach(pt => { pt.combatStance = 'aggressive'; pt.stance = 'aggressive'; pt.behavior = 'aggressive'; pt._v185ManualStance = true; pt.resting = false; });
      wave(sl.color);
      toast(`🔥 Toàn đàn: Chủ Động! (${listening.length} thú)`, 'good');
    }
    saveGame(true);
  }

  function startWhistleAim(mode) {
    state.whistleAim = { mode: mode === 'rally' ? 'rally' : 'attack' };
    const ban = document.getElementById('whistle-aim-banner');
    const txt = document.getElementById('whistle-aim-text');
    if (ban) {
      ban.classList.remove('hidden');
      ban.classList.toggle('rally-mode', state.whistleAim.mode === 'rally');
    }
    if (txt) {
      txt.textContent = state.whistleAim.mode === 'rally'
        ? '🚩 Chạm vào vị trí hoặc Minimap để cắm Cờ Tập Kết'
        : '🎯 Chạm vào 1 sinh vật trên bản đồ để chỉ định tấn công';
    }
  }

  function cancelWhistleAim() {
    state.whistleAim = null;
    const ban = document.getElementById('whistle-aim-banner');
    if (ban) ban.classList.add('hidden');
  }

  const WHISTLE_HEARING_RANGE = 750;
  function executeWhistleAim(wx, wy) {
    if (!state.whistleAim) return false;
    const mode = state.whistleAim.mode;
    cancelWhistleAim();
    const petsHere = (state.pets || []).filter(pt => pt.zoneId === state.zoneId && pt.hp > 0);
    const listeningPets = petsHere.filter(pt => !pt.ignoreWhistles && Math.hypot(pt.x - state.player.x, pt.y - state.player.y) <= WHISTLE_HEARING_RANGE);
    const outOfRange = petsHere.length - listeningPets.length;
    if (mode === 'attack') {
      let best = null, bestD = 130;
      let bestSleep = null, bestSleepD = 130;
      (state.entities || []).forEach(e => {
        if (!e || e.dead) return;
        const d = Math.hypot(e.x - wx, e.y - wy);
        if (d > 130) return;
        if (e.sleeping || e.hackable || e.submitting) {
          if (d < bestSleepD) { bestSleepD = d; bestSleep = e; }
        } else if (d < bestD) {
          bestD = d; best = e;
        }
      });
      if (!best && bestSleep) {
        toast('💤 Mục tiêu đang ngủ, không thể chỉ định tấn công!', 'info');
        return true;
      }
      if (!best) { toast('Không có mục tiêu trong bán kính 130px!', 'info'); return true; }
      state.whistleTarget = { ref: best, until: state.time + 25.0, maxDur: 25.0, locked: true };
      state.fx.push({ kind: 'whistle_wave', x: state.player.x, y: state.player.y, r: 240, color: '#ff5252', life: 0.45, maxLife: 0.45 });
      const fighters = listeningPets
        .filter(pt => (pt.combatStance || 'neutral') !== 'passive' && !pt.sleeping && !pt.isSleeping)
        .sort((a, b) => Math.hypot(a.x - best.x, a.y - best.y) - Math.hypot(b.x - best.x, b.y - best.y));
      fighters.forEach((pt, idx) => {
        pt.whistleTarget = best;
        pt.aiTarget = { ref: best, kind: 'wild' };
        pt.combatTarget = best;
        pt.resting = false;
        pt.reactionDelay = idx === 0 ? 0 : Math.min(0.24, idx * 0.04);
      });
      toast(`🎯 Ra lệnh ${fighters.length} thú trong tầm nghe tấn công ${best.name}!` + (outOfRange > 0 ? ` (${outOfRange} ở ngoài tầm)` : ''), 'good');
      if (window.KNG.Audio) window.KNG.Audio.play('click');
      saveGame(true);
      return true;
    }
    // rally mode — 1.8s green ARK chevron, ONLY pets within 750px hearing range respond!
    state.rallyPoint = { zoneId: state.zoneId, x: Math.round(wx), y: Math.round(wy), r: 110, until: state.time + 1.8, maxDur: 1.8 };
    state.fx.push({ kind: 'whistle_wave', x: state.player.x, y: state.player.y, r: 220, color: '#38e88c', life: 0.45, maxLife: 0.45 });
    const n = listeningPets.length;
    listeningPets.forEach((pt, i) => {
      const ang = (Math.PI * 2 * i) / Math.max(1, n);
      const rad = n <= 1 ? 0 : (n <= 4 ? 36 : 52);
      pt.moveMode = 'stay';
      pt.whistleTarget = null;
      pt.aiTarget = null;
      pt.anchorX = Math.round(wx + Math.cos(ang) * rad);
      pt.anchorY = Math.round(wy + Math.sin(ang) * rad);
      pt.rallyMove = true;
    });
    toast(`🚩 Còi Tập Kết! ${n} thú trong tầm nghe (${WHISTLE_HEARING_RANGE}px) đang di chuyển.` + (outOfRange > 0 ? ` (${outOfRange} thú ở quá xa)` : ''), 'good');
    saveGame(true);
    return true;
  }

  const _hudCache = { partySig: '', bars: Object.create(null), gold: -1 };
  function setBarWidthDirty(id, pctVal) {
    const rounded = Math.max(0, Math.min(100, Math.round(pctVal)));
    if (_hudCache.bars[id] === rounded) return;
    const el = document.getElementById(id);
    if (!el) return;
    _hudCache.bars[id] = rounded;
    el.style.width = rounded + '%';
  }
  let _lastMiniTs = 0, _lastHudTs = 0;

  function updateHUD() {
    syncSinglePauseUI();
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    const ownerWrap = document.getElementById('bar-owner-hp-wrap');
    document.getElementById('hud-gm-badge').classList.toggle('hidden', !state.isAdmin);
    const gmHudBtn = document.getElementById('btn-gm-hud');
    if (gmHudBtn) gmHudBtn.classList.toggle('hidden', !state.isAdmin);
    const goldInt = Math.floor(Number(p.gold) || 0);
    if (_hudCache.gold !== goldInt) {
      _hudCache.gold = goldInt;
      const gv = document.getElementById('hud-gold-val');
      if (gv) gv.textContent = goldInt.toLocaleString('vi-VN');
    }
    const netEl = document.getElementById('hud-net-status');
    if (netEl) {
      const online = window.KNG.MP.netOnline;
      netEl.textContent = online ? 'ONLINE' : 'OFFLINE';
      netEl.className = 'net-pill ' + (online ? 'online' : 'offline');
    }
    const partyEl = document.getElementById('party-hud');
    if (partyEl) {
      const members = (window.KNG.MP && window.KNG.MP.party && window.KNG.MP.party.members) || [];
      if (!members.length) {
        if (_hudCache.partySig !== '') { _hudCache.partySig = ''; partyEl.classList.add('hidden'); }
      } else {
        partyEl.classList.remove('hidden');
        const nextPartyHtml = members.map(m => {
          const pr = Object.values(state.peers || {}).find(x => x.name === m.name);
          const hp = pr ? Math.round(pr.hp || 100) : 100, mhp = pr ? (pr.maxHp || 100) : 100;
          const pct = Math.max(0, Math.min(100, Math.round(hp / Math.max(1, mhp) * 100)));
          return `<div class="party-row"><span>🤝 ${escHtml(m.name)}</span><div class="p-bar"><div class="p-fill" style="width:${pct}%"></div></div></div>`;
        }).join('');
        if (_hudCache.partySig !== nextPartyHtml) {
          _hudCache.partySig = nextPartyHtml;
          partyEl.innerHTML = nextPartyHtml;
        }
      }
    }
    if (state.mounted && state.activePet) {
      const mt = state.activePet;
      const mspSta = window.KNG.CREATURE_MAP[mt.creatureId];
      ensurePetStamina(mt, mspSta);
      const pend = (mt.pendingPts || 0) + (mt.statPts || 0);
      document.getElementById('hud-hero-name').textContent = `🐎 ${mt.name}`;
      document.getElementById('hud-lv').textContent = 'Lv.' + mt.lv;
      document.getElementById('hud-hero-realm').textContent = `ATK ${mt.atk}${pend > 0 ? ' ⬆️' + pend : ''}`;
      setBarWidthDirty('bar-hp', (mt.hp / Math.max(1, mt.maxHp)) * 100);
      document.getElementById('txt-hp').textContent = `🐾 ${Math.round(mt.hp)}/${mt.maxHp}`;
      setBarWidthDirty('bar-sta', (mt.sta / Math.max(1, mt.maxSta)) * 100);
      document.getElementById('txt-sta').textContent = `🐾 ${Math.round(mt.sta)}/${mt.maxSta}`;
      const barExpM = document.getElementById('bar-exp');
      barExpM.classList.remove('cap-gold');
      setBarWidthDirty('bar-exp', (mt.exp / Math.max(1, mt.maxExp || 100)) * 100);
      document.getElementById('txt-exp').textContent = pend > 0 ? `+${pend} ĐIỂM CHỜ [E]` : `${Math.round(mt.exp || 0)}/${mt.maxExp || 100}`;
      if (ownerWrap) {
        ownerWrap.classList.remove('hidden');
        setBarWidthDirty('bar-owner-hp', (p.hp / Math.max(1, p.maxHp)) * 100);
        document.getElementById('txt-owner-hp').textContent = `🧑 Chủ ${Math.round(p.hp)}/${p.maxHp}`;
      }
    } else {
      document.getElementById('hud-hero-name').textContent = p.name;
      document.getElementById('hud-lv').textContent = 'Lv.' + p.lv;
      document.getElementById('hud-hero-realm').textContent = window.KNG.getRealmName(p.lv);
      setBarWidthDirty('bar-hp', (p.hp / Math.max(1, p.maxHp)) * 100);
      document.getElementById('txt-hp').textContent = `${Math.round(p.hp)}/${p.maxHp}`;
      setBarWidthDirty('bar-sta', (p.sta / Math.max(1, p.maxSta)) * 100);
      document.getElementById('txt-sta').textContent = `${Math.round(p.sta)}/${p.maxSta}`;
      const expCap = getPlayerMaxLevel();
      const atSubCap = p.lv >= expCap && expCap < ABSOLUTE_MAX_LEVEL;
      const barExp = document.getElementById('bar-exp');
      setBarWidthDirty('bar-exp', (p.exp / Math.max(1, p.maxExp)) * 100);
      barExp.classList.toggle('cap-gold', atSubCap);
      document.getElementById('txt-exp').textContent = atSubCap
        ? `LV.${p.lv} MAX — HẠ SIÊU BOSS ĐỂ ĐỘT PHÁ!`
        : `${Math.round(p.exp)}/${p.maxExp}`;
      if (ownerWrap) ownerWrap.classList.add('hidden');
    }
    setBarWidthDirty('bar-food', (p.food / Math.max(1, p.maxFood)) * 100);
    document.getElementById('txt-food').textContent = `🍖 ${Math.round(p.food)}/${p.maxFood}`;
    const oxyWrap = document.getElementById('bar-oxy-wrap');
    const wNow = getWeapon();
    const armNow = window.KNG.ARMORS.find(a => a.id === p.armorId);
    const armInfOxy = p.armorId === 'diving_suit' || p.armorId === 'quantum_armor' || !!(armNow && armNow.infOxy) || !!(wNow && wNow.infOxy);
    if (oxyWrap) {
      oxyWrap.classList.toggle('hidden', !state.diving && (p.oxy === undefined || p.oxy >= 99));
      const ov = armInfOxy ? 100 : Math.max(0, p.oxy === undefined ? 100 : p.oxy);
      document.getElementById('bar-oxy').style.width = ov + '%';
      document.getElementById('txt-oxy').textContent = armInfOxy ? '🫧 O₂ ∞' : `🫧 O₂ ${Math.round(ov)}/100`;
    }

    const zone = window.KNG.ZONES[state.zoneId];
    document.getElementById('hud-zone-name').textContent = (state.diving ? '🤿 Đáy ' : '') + (zone ? zone.name : '');
    const elevNow = getElevationAt(zone, p.x, p.y);
    const elevLbl = elevNow <= -2 ? '-2 (Vực sâu)' : elevNow === -1 ? '-1 (Nước nông)' : elevNow === 0 ? '0 (Đồng bằng)' : elevNow === 1 ? '+1 (Đồi thấp)' : elevNow === 2 ? '+2 (Cao nguyên)' : '+3 (Đỉnh cao)';
    const encLbl = (state.encumbrance && state.encumbrance.label) ? ` • ${state.encumbrance.label}` : (state.windedTimer > 0 ? ' • 😮‍💨 Hụt hơi' : '');
    document.getElementById('hud-elev').textContent = (state.diving ? 'Đáy Biển (-2)' : `Tầng ${state.flying ? '+3 (Bay)' : elevLbl}`) + encLbl;
    document.getElementById('hud-coords').textContent = `${Math.round(p.x)}, ${Math.round(p.y)}`;
    document.getElementById('minimap-zone-tag').textContent = zone ? zone.code : '';
    document.getElementById('hud-fps').textContent = `${curFps}FPS`;
    document.getElementById('hud-fps').classList.toggle('hidden', state.settings.showFps === false);
    const dashCdEl = document.getElementById('dash-cd');
    if (dashCdEl) dashCdEl.style.height = (p.dashCd > 0 ? Math.min(100, (p.dashCd / 0.85) * 100) : 0) + '%';

    const w = getWeapon();
    const rs = weaponCtrl ? weaponCtrl.getHudState(w.id, w, getInvAmmoAdapter(w)) : null;
    if (hotbarCtrl) {
      const bagOpenNow = currentModal === 'bag' || currentModal === 'craft' || currentModal === 'vault' || currentModal === 'campfire' || currentModal === 'pet_detail';
      if (!window.KNG.isDraggingItem) hotbarCtrl.sync({ state, weaponCtrl, ammoAdapterFn: getInvAmmoAdapter, bagOpen: bagOpenNow });
    }
    const bWhMini = document.getElementById('btn-whistle-mini');
    if (bWhMini) {
      const hasAnyPet = (state.pets || []).length > 0;
      bWhMini.classList.toggle('hidden', !hasAnyPet);
    }
    const hWarn = document.getElementById('hud-hunger-warn');
    if (hWarn) {
      const fdRatio = (p.food || 0) / Math.max(1, p.maxFood || 100);
      if ((p.food || 0) <= 0) {
        hWarn.classList.remove('hidden');
        hWarn.classList.add('starving');
        hWarn.textContent = '⚠ ĐÓI KIỆT SỨC — ĐANG MẤT MÁU!';
      } else if (fdRatio <= 0.15) {
        hWarn.classList.remove('hidden', 'starving');
        hWarn.textContent = '🍖 Đang Đói!';
      } else {
        hWarn.classList.add('hidden');
        hWarn.classList.remove('starving');
      }
    }
    const oWarn = document.getElementById('hud-oxy-warn');
    if (oWarn) {
      const isDrowning = state.diving && !armInfOxy && (p.oxy || 0) <= 0;
      oWarn.classList.toggle('hidden', !isDrowning);
    }
    const bAtkHud = document.getElementById('btn-attack');
    if (bAtkHud) {
      const aIc = bAtkHud.querySelector('.arc-icon');
      const aKy = bAtkHud.querySelector('.arc-key');
      if (state.equippedSnare && !state.mounted) {
        const snIt = window.KNG.ITEMS && window.KNG.ITEMS[state.equippedSnare];
        if (aIc) aIc.textContent = (snIt && snIt.icon) || '🪢';
        if (aKy) aKy.textContent = 'NÉM';
        bAtkHud.title = `Giữ để tụ lực ném ${(snIt && snIt.name) || 'Bola/Lưới'}`;
      } else {
        if (aIc) aIc.textContent = '⚔';
        if (aKy) aKy.textContent = 'ĐÁNH';
        bAtkHud.title = 'Đánh / Bắn / Khai thác (Twin-Stick 360°)';
      }
    }
    const qBtnHud = document.getElementById('btn-skill-q');
    if (qBtnHud) {
      const qIc = qBtnHud.querySelector('.arc-icon');
      const qKy = qBtnHud.querySelector('.arc-key');
      if (state.mounted && state.activePet && window.KNG.getCreatureSecondaryProfile) {
        const spQ = window.KNG.CREATURE_MAP[state.activePet.creatureId];
        const secQ = window.KNG.getCreatureSecondaryProfile(spQ);
        if (qIc) qIc.textContent = secQ.icon;
        if (qKy) qKy.textContent = secQ.shortLabel;
        qBtnHud.title = `${secQ.name} (Q / Chuột Phải)`;
        const cdQ = state.activePet.atk2Cd || 0;
        const maxQ = state.activePet.atk2MaxCd || secQ.cd || 2.2;
        document.getElementById('skill-q-cd').style.height = (cdQ > 0 ? Math.min(100, (cdQ / maxQ) * 100) : 0) + '%';
      } else {
        if (qIc) qIc.textContent = '⚡';
        if (qKy) qKy.textContent = isTouchUI() ? 'Chiêu' : 'Q';
        qBtnHud.title = isTouchUI() ? 'Kỹ năng Tướng' : 'Kỹ năng Tướng (Q)';
        document.getElementById('skill-q-cd').style.height = (p.qCd > 0 ? Math.min(100, (p.qCd / hero.skillCd) * 100) : 0) + '%';
      }
    }
    const bRel = document.getElementById('btn-reload');
    if (bRel) {
      const showReload = !state.mounted && !!(rs && rs.isRanged && w.ammo && rs.curMag < rs.magSize);
      bRel.classList.toggle('hidden', !showReload);
      const relCd = document.getElementById('reload-cd');
      if (relCd) relCd.style.height = (rs && rs.isReloading ? Math.round((1 - rs.reloadProg) * 100) : 0) + '%';
    }
    const bAtk2 = document.getElementById('btn-mount-atk2');
    if (bAtk2) bAtk2.classList.add('hidden');
    const bMS = document.getElementById('btn-mount-skill');
    if (bMS) {
      if (state.mounted && state.activePet) {
        const mspSk = window.KNG.CREATURE_MAP[state.activePet.creatureId];
        ensurePetStamina(state.activePet, mspSk);
        const spSkill = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(mspSk, state.activePet.element);
        const canRoarM = !!(mspSk && window.KNG.getAttackProfile && window.KNG.getAttackProfile(mspSk).canRoar);
        if (spSkill || canRoarM) {
          bMS.classList.remove('hidden', 'ms-fire', 'ms-ice', 'ms-lightning', 'ms-poison', 'ms-mecha', 'ms-roar', 'low-sta');
          const cost = spSkill ? getSpecialStaCost(spSkill, state.activePet) : 10;
          const cd = spSkill ? (state.activePet.specialCd || 0) : (state.activePet.roarCd || 0);
          const maxCd = spSkill ? (state.activePet.specialMaxCd || spSkill.cd || 6) : 8;
          bMS.classList.add(spSkill ? spSkill.cls : 'ms-roar');
          if (state.activePet.sta < cost || cd > 0) bMS.classList.add('low-sta');
          document.getElementById('mount-skill-icon').textContent = spSkill ? spSkill.icon : '🔊';
          document.getElementById('mount-skill-cost').textContent = `-${cost}⚡`;
          document.getElementById('mount-skill-cd').style.height = (cd > 0 ? Math.min(100, (cd / maxCd) * 100) : 0) + '%';
          document.getElementById('mount-skill-cd-sec').textContent = cd > 0 ? cd.toFixed(1) + 's' : '';
        } else {
          bMS.classList.add('hidden');
        }
      } else {
        bMS.classList.add('hidden');
      }
    }
    // Secondary signature bio-skill button (only for mounts having a distinct elemental/mecha primary)
    const bMS2 = document.getElementById('btn-mount-skill-2');
    const shownSkIds = [];
    if (state.mounted && state.activePet) {
      const sp2 = window.KNG.CREATURE_MAP[state.activePet.creatureId];
      const prim2 = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(sp2, state.activePet.element);
      const bio2 = window.KNG.getCreatureBioSkill && window.KNG.getCreatureBioSkill(sp2);
      if (prim2) shownSkIds.push(prim2.id);
      const showBio = !!(bio2 && prim2 && bio2.id !== prim2.id);
      if (bMS2) {
        if (showBio) {
          shownSkIds.push(bio2.id);
          const c2 = getSpecialStaCost(bio2, state.activePet);
          const cd2 = state.activePet.bioCd || 0;
          const max2 = state.activePet.bioMaxCd || bio2.cd || 6;
          bMS2.className = 'arc-btn arc-mount-skill arc-mount-skill-2 ' + (bio2.cls || 'ms-roar') + ((state.activePet.sta < c2 || cd2 > 0) ? ' low-sta' : '');
          bMS2.title = bio2.name + ' (Shift+R)';
          document.getElementById('mount-skill2-icon').textContent = bio2.icon;
          document.getElementById('mount-skill2-cd').style.height = (cd2 > 0 ? Math.min(100, (cd2 / max2) * 100) : 0) + '%';
          document.getElementById('mount-skill2-cd-sec').textContent = cd2 > 0 ? cd2.toFixed(1) + 's' : '';
        } else {
          bMS2.classList.add('hidden');
        }
      }
    } else if (bMS2) {
      bMS2.classList.add('hidden');
    }
    // Skill-Q cooldown overlay is updated dynamically above (mounted Secondary vs Hero Q)
    const bMt = document.getElementById('btn-mount'); if (bMt) bMt.classList.toggle('active', !!state.mounted);
    const msp = state.mounted && state.activePet ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
    const canFly = state.mounted && state.activePet && state.activePet.habitat === 'air';
    document.getElementById('btn-fly').classList.toggle('hidden', !canFly);
    document.getElementById('btn-fly').classList.toggle('active', !!state.flying);
    document.getElementById('btn-grab').classList.toggle('hidden', !(canFly && state.flying));
    document.getElementById('btn-grab').classList.toggle('active', !!state.grabbedEntity);
    const canDiveNow = !!(state.diving || (canDiveAt(zone, p.x, p.y) && (!state.mounted || (state.activePet && (isPureAquaticSpecies(msp) || isAmphibiousSpecies(msp))))));
    const bDive = document.getElementById('btn-dive'); if (bDive) { bDive.classList.toggle('hidden', !canDiveNow); bDive.classList.toggle('active', !!state.diving); }
    const bDash = document.getElementById('btn-dash'); if (bDash) bDash.classList.toggle('active', !!state.sitting);
    const canRoar = !!(msp && window.KNG.getAttackProfile && window.KNG.getAttackProfile(msp).canRoar);
    const bRoar = document.getElementById('btn-roar'); if (bRoar) bRoar.classList.toggle('hidden', !canRoar || shownSkIds.includes('apex_roar'));

    const ev = window.KNG.MP.getActiveEvent();
    const evEl = document.getElementById('hud-event-banner');
    if (state.worldEvent && state.worldEvent.endsAt > state.time) {
      const leftS = Math.ceil(state.worldEvent.endsAt - state.time);
      evEl.classList.remove('hidden');
      evEl.textContent = `${state.worldEvent.name} (${leftS}s)`;
    } else if (ev) {
      evEl.classList.remove('hidden'); evEl.textContent = '⚡ ' + ev.name;
    }

    renderPinnedTargetHUD();
    updateStatusBarHUD();
    updateAutoBossHUD(0);
    if (hero && hero.id !== _lastAvatarHeroId) {
      window.KNG.Render.drawHeroAvatar(avatarCanvas, hero);
      _lastAvatarHeroId = hero.id;
    }
  }

  function updateAutoBossHUD(dt) {
    const bWrap = document.getElementById('boss-bar-wrap');
    if (!bWrap) return;
    const p = state.player;
    let cur = state.activeBoss;
    // Keep locked until dead or > 1100px
    if (cur && (cur.dead || Math.hypot(cur.x - p.x, cur.y - p.y) > 1100)) cur = null;
    if (!cur) {
      let best = null, bd = 850;
      (state.entities || []).forEach(e => {
        if (e.dead) return;
        const qual = e.isBoss || (e.isElite && (e.lv >= 40 || (e.damageContributors && e.damageContributors.player)));
        if (!qual) return;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bd) { bd = d; best = e; }
      });
      cur = best;
      if (cur && state.activeBoss !== cur) state.bossDelayHp = cur.hp;
    }
    state.activeBoss = cur;
    if (!cur) { bWrap.classList.add('hidden'); return; }
    bWrap.classList.remove('hidden');
    bWrap.classList.toggle('boss-elite', !cur.isBoss && !!cur.isElite);
    if (state.bossDelayHp === undefined || state.bossDelayHp < cur.hp) state.bossDelayHp = cur.hp;
    else state.bossDelayHp += (cur.hp - state.bossDelayHp) * Math.min(1, (dt || 0.016) * 2.8);
    const pct = Math.max(0, Math.min(100, (cur.hp / Math.max(1, cur.maxHp)) * 100));
    const dPct = Math.max(pct, Math.min(100, (state.bossDelayHp / Math.max(1, cur.maxHp)) * 100));
    const av = document.getElementById('boss-avatar'); if (av) av.textContent = cur.isBoss ? (cur.spec.shape === 'kraken' ? '🐙' : '👹') : '★';
    const tl = document.getElementById('boss-title'); if (tl) tl.textContent = cur.isBoss ? (cur.title || cur.spec.title || 'Siêu Boss') : 'Tinh Anh';
    document.getElementById('boss-name').textContent = `[Lv.${cur.lv}] ${cur.name}`;
    document.getElementById('boss-hp-text').textContent = `${Math.round(cur.hp)}/${cur.maxHp} (${Math.round(pct)}%)`;
    document.getElementById('boss-hp-fill').style.width = pct + '%';
    const dl = document.getElementById('boss-hp-delay'); if (dl) dl.style.width = dPct + '%';
    const dotsEl = document.getElementById('boss-dots');
    if (dotsEl) {
      dotsEl.innerHTML = Object.entries(cur.statusEffects || {}).map(([k, v]) => {
        const df = window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[k];
        if (!df) return '';
        return `<span class="boss-dot-pill" style="border-color:${df.color};color:${df.color}">${df.icon}${v.stacks > 1 ? 'x' + v.stacks : ''} ${v.timer.toFixed(1)}s</span>`;
      }).join('');
    }
  }

  function updateTrackerUI() {
    const body = document.getElementById('tracker-body'); if (!body || !state.dailyQuests) return;
    const tuts = window.KNG.TUTORIAL_STEPS || [];
    const curTut = (state.tutorialStep || 0) < tuts.length ? tuts[state.tutorialStep || 0] : null;
    const list = Array.isArray(state.dailyQuests.list) ? state.dailyQuests.list : [];
    const doneCnt = list.filter(q => q.prog >= q.goal).length;
    let html = curTut ? `<div class="tracker-row" style="color:#7ef2ff;border-bottom:1px solid rgba(126,242,255,0.25);padding-bottom:2px"><span><b>★ ${curTut.title}</b><br><small>${curTut.desc}</small></span></div>` : '';
    html += `<div class="tracker-row" style="color:#fde047;font-size:9.5px"><span><b>📅 NV Ngày (${doneCnt}/${list.length})</b></span><span>[J]</span></div>`;
    const shown = list.filter(q => !q.claimed).slice(0, 3);
    html += (shown.length ? shown : list.slice(0, 3)).map(q => `<div class="tracker-row ${q.prog >= q.goal ? 'done' : ''}"><span>${q.title}</span><span>${q.prog}/${q.goal}</span></div>`).join('');
    body.innerHTML = html;
  }

  // Survival Pet Natural HP Regen, Oxygen/Drowning & ARK Food Drain/Auto-Eat
  function tickPetSurvival(pet, sp, dt) {
    if (!pet || pet.hp <= 0) return;
    if (window.KNG.Taming && window.KNG.Taming.ensurePetInventory) window.KNG.Taming.ensurePetInventory(pet, sp);
    if (pet.eatT > 0) pet.eatT = Math.max(0, pet.eatT - dt);
    // Pet Oxygen & Drowning (water species have infinite Oxygen!)
    pet.maxOxy = Math.max(100, pet.maxOxy || 100);
    if (pet.oxy === undefined) pet.oxy = pet.maxOxy;
    const isAquatic = !!(window.KNG.isSpeciesAquaticOrSemi ? window.KNG.isSpeciesAquaticOrSemi(sp) : (sp && sp.habitat === 'water'));
    const petUnderwater = !isAquatic && state.diving && pet.zoneId === state.zoneId;
    if (isAquatic) {
      pet.oxy = pet.maxOxy;
      pet.surfacing = false;
    } else if (petUnderwater) {
      pet.oxy = Math.max(0, pet.oxy - 3.5 * dt);
      if (pet.oxy < pet.maxOxy * 0.30 && !(state.mounted && state.activePet === pet)) {
        pet.surfacing = true;
      }
      if (pet.oxy <= 0) {
        const drownDmg = (0.05 * pet.maxHp + 4) * dt;
        pet.hp = Math.max(0, pet.hp - drownDmg);
        if (Math.random() < 0.04) floater(pet.x, pet.y - 36, '🫧 Ngạt nước!', '#5ef2ff');
        if (pet.hp <= 0) {
          killTamedPetPermanently(pet, 'chết ngạt dưới nước');
          return;
        }
      }
    } else {
      pet.oxy = Math.min(pet.maxOxy, pet.oxy + 0.25 * pet.maxOxy * dt);
      if (pet.oxy > pet.maxOxy * 0.6) pet.surfacing = false;
    }
    if (pet.statusEffects && Object.keys(pet.statusEffects).length) {
      Object.keys(pet.statusEffects).forEach(dk => {
        const st = pet.statusEffects[dk];
        const def = window.KNG.DOT_DEFS && window.KNG.DOT_DEFS[dk];
        if (!st || !def) { delete pet.statusEffects[dk]; return; }
        st.timer -= dt; st.tickAcc = (st.tickAcc || 0) + dt;
        if (st.tickAcc >= def.tick) {
          st.tickAcc = 0;
          const d = dk === 'bleed' ? Math.max(2, Math.round((pet.maxHp || 100) * def.pctHp * (st.stacks || 1))) : Math.max(2, Math.round((def.dmg || 6) * (st.stacks || 1)));
          pet.hp = Math.max(0, pet.hp - d);
          pet.lastDamagedAt = state.time;
          if (pet.zoneId === state.zoneId) floater(pet.x, pet.y - 34, `${def.icon}-${d}`, def.color);
          if (pet.hp <= 0) { killTamedPetPermanently(pet, 'tử trận vì hiệu ứng ' + dk); return; }
        }
        if (st.timer <= 0) delete pet.statusEffects[dk];
      });
    }
    const maxF = pet.maxFood || 100;
    const curF = pet.food !== undefined ? pet.food : maxF;
    const hasDot = pet.statusEffects && Object.keys(pet.statusEffects).some(k => pet.statusEffects[k] && pet.statusEffects[k].t > 0);
    if ((pet.lastDamagedAt || -99) > state.time) pet.lastDamagedAt = -99;
    const outOfCombat = (state.time - (pet.lastDamagedAt || -99)) >= 6.0;
    const isHealing = pet.hp < pet.maxHp && !hasDot && outOfCombat && curF > 0 && (pet.oxy || 0) > 0;
    if (_arkWS && _arkWS.tickCreatureFoodAndAutoEat) {
      const ae = _arkWS.tickCreatureFoodAndAutoEat(pet, dt, {
        moving: !!pet.moving,
        healing: isHealing,
        sleeping: !!pet.resting,
        spec: sp
      });
      if (ae && ae.ate && pet.zoneId === state.zoneId) floater(pet.x, pet.y - 36, '🍖 Tự ăn', '#a5f59d');
    } else {
      pet.autoEatCd = (pet.autoEatCd === undefined ? 2.0 : pet.autoEatCd) - dt;
      if (pet.autoEatCd <= 0) {
        pet.autoEatCd = 2.0;
        if (window.KNG.Taming && window.KNG.Taming.petAutoEatFromInv && window.KNG.Taming.petAutoEatFromInv(pet, sp)) {
          if (pet.zoneId === state.zoneId) floater(pet.x, pet.y - 36, '🍖 Tự ăn', '#a5f59d');
        }
      }
    }
    if (isHealing && curF > 0) {
      const rate = (state.zoneId === 'camp' || pet.zoneId === 'camp') ? 0.012 : 0.008;
      const gain = Math.min(pet.maxHp - pet.hp, pet.maxHp * rate * dt);
      const fCost = gain * 0.15;
      if (curF >= fCost) {
        pet.hp = Math.min(pet.maxHp, pet.hp + gain);
        pet.food = Math.max(0, curF - fCost);
      }
      pet.regenFxCd = (pet.regenFxCd || 2.5) - dt;
      if (pet.regenFxCd <= 0) {
        pet.regenFxCd = 2.5;
        if (pet.zoneId === state.zoneId) spawnParticles(pet.x, pet.y - 18, 'dot', 3, '#6ef09a');
      }
    } else if (curF <= 0 && pet.zoneId !== null && pet.hp > 0) {
      // Starvation HP drain for released pets (Cryopod frozen!)
      pet.hp = Math.max(0, pet.hp - pet.maxHp * 0.008 * dt);
      if (pet.hp <= 0) {
        killTamedPetPermanently(pet, 'chết đói');
      }
    }
  }

  function tickGiantFootsteps(dt) {
    if (!state || !state.player || !dt || dt <= 0) return;
    if (state.giantStepShake) {
      state.giantStepShake.life -= dt;
      if (state.giantStepShake.life <= 0) state.giantStepShake = null;
    }
    const shakeOn = state.settings.giantStepShake !== false && state.settings.screenShake !== false;
    if (!shakeOn) state.giantStepShake = null;

    const p = state.player;
    const zone = window.KNG.ZONES[state.zoneId];
    const calcSpeed = (actor) => {
      if (actor._gsPrevX === undefined) {
        actor._gsPrevX = actor.x;
        actor._gsPrevY = actor.y;
        return 0;
      }
      const d = Math.hypot(actor.x - actor._gsPrevX, actor.y - actor._gsPrevY);
      actor._gsPrevX = actor.x;
      actor._gsPrevY = actor.y;
      return d / dt;
    };

    let best = null;
    let bestDist = Infinity;
    const consider = (actor, isBoss, isPet, cid) => {
      if (!actor || actor.dead || actor.sleeping || (actor.snaredTimer || 0) > 0) return;
      const spd = calcSpeed(actor);
      if (spd < 18) return;
      const isRidingThis = !!(isPet && state.mounted && state.activePet && state.activePet.uid === actor.uid);
      if (isRidingThis && state.flying) return;
      const hab = actor.habitat || (actor.spec && actor.spec.habitat) || 'land';
      if (hab === 'air' || hab === 'water') return;
      if (zone && isInWater(zone, actor.x, actor.y)) return;
      const maxRange = isBoss ? 620 : 480;
      const dist = isRidingThis ? 0 : Math.hypot(actor.x - p.x, actor.y - p.y);
      if (dist > maxRange) return;
      if (dist < bestDist) {
        bestDist = dist;
        best = { actor, isBoss, isPet, isRidingThis, cid, dist, maxRange };
      }
    };

    const ents = state.entities || [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || (!e.isBoss && !GIANT_LAND_SPECIES.has(e.creatureId))) continue;
      consider(e, !!e.isBoss, false, e.creatureId);
    }
    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0 || !GIANT_LAND_SPECIES.has(pt.creatureId)) continue;
      consider(pt, false, true, pt.creatureId);
    }

    state.giantStepCd = Math.max(0, (state.giantStepCd || 0) - dt);
    if (!best || state.giantStepCd > 0) return;

    const prox = Math.pow(Math.max(0, 1 - best.dist / best.maxRange), 1.6);
    const mult = best.isPet ? (best.isRidingThis ? 0.24 : 0.35) : 1.0;
    const isHeavy = best.isBoss || GIANT_HEAVY_SPECIES.has(best.cid);
    const interval = best.isBoss ? 0.75 : (isHeavy ? 0.88 : 0.74);
    state.giantStepCd = interval;

    const effProx = prox * mult;
    if (effProx >= 0.04 && window.KNG.Audio) {
      window.KNG.Audio.play('giant_step', { prox: effProx });
    }
    if (shakeOn && effProx >= 0.03) {
      const baseAmp = best.isBoss ? 3.4 : (isHeavy ? 2.2 : 1.35);
      const dur = best.isBoss ? 0.16 : 0.14;
      state.giantStepShake = { amp: baseAmp * effProx, life: dur, maxLife: dur };
    }
  }

  function step(dt) {
    tickCorpses();
    if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.update(dt, state);
    if (state.camShake > 0) state.camShake = state.settings.screenShake === false ? 0 : Math.max(0, state.camShake - dt);
    if (state.hitStop > 0) return;
    if (state.ignoreMountCollisionTimer > 0) state.ignoreMountCollisionTimer = Math.max(0, state.ignoreMountCollisionTimer - dt);
    state.time += dt;
    state.playTimeSeconds = (Number(state.playTimeSeconds) || 0) + dt;
    // Chu kỳ Ngày / Đêm tự động theo daySpeed (Ngày 360s, Đêm 240s)
    const _dayLen = 360, _nightLen = 240, _cycleLen = _dayLen + _nightLen;
    if (state.dayCycleSec === undefined) state.dayCycleSec = state.isNight ? _dayLen + 10 : 60;
    state.dayCycleSec = (state.dayCycleSec + dt * getWorldRates().daySpeed) % _cycleLen;
    const _nextNight = state.dayCycleSec >= _dayLen;
    if (_nextNight !== !!state.isNight) {
      state.isNight = _nextNight;
      toast(_nextNight ? '🌙 Màn đêm đã buông xuống — thú săn đêm bắt đầu hoạt động!' : '☀️ Bình minh lên rồi — bầu trời sáng trở lại!', 'info');
    }
    tickGiantFootsteps(dt);
    if (window.KNG.ArkCreatureSkillsV222) window.KNG.ArkCreatureSkillsV222.tick(dt, state, getSkillV222Api());
    state._chestSyncCd = (state._chestSyncCd || 0) - dt;
    if (state._chestSyncCd <= 0) {
      state._chestSyncCd = 5.0;
      (state.chests || []).forEach(ch => { if (ch && ch.opened && !isChestOpened(ch.key)) ch.opened = false; });
    }
    const p = state.player, zone = window.KNG.ZONES[state.zoneId];
    if (p.qCd > 0) p.qCd = Math.max(0, p.qCd - dt);
    if (p.atkCd > 0) p.atkCd = Math.max(0, p.atkCd - dt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.speedBuff > 0) p.speedBuff = Math.max(0, p.speedBuff - dt);
    if (p.swingT > 0) p.swingT = Math.max(0, p.swingT - dt * 5.2);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 6.5);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.eatT > 0) p.eatT = Math.max(0, p.eatT - dt);
    if (p.respawnShield > 0) p.respawnShield = Math.max(0, p.respawnShield - dt);
    if (p.dashIframes > 0) p.dashIframes = Math.max(0, p.dashIframes - dt);
    // Tick fading dash afterimage ghosts
    for (let i = (state.afterimages || []).length - 1; i >= 0; i--) {
      state.afterimages[i].life -= dt;
      if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
    }
    if (state.camShake > 0) state.camShake = state.settings.screenShake === false ? 0 : Math.max(0, state.camShake - dt);
    if (state.mountPreviewT > 0) state.mountPreviewT = Math.max(0, state.mountPreviewT - dt);
    if (state.smokeTimer > 0) state.smokeTimer = Math.max(0, state.smokeTimer - dt);
    if (state.tameAuraTimer > 0) state.tameAuraTimer = Math.max(0, state.tameAuraTimer - dt);
    if (state.tameBoostTimer > 0) state.tameBoostTimer = Math.max(0, state.tameBoostTimer - dt);
    if (state.flareTimer > 0) {
      state.flareTimer = Math.max(0, state.flareTimer - dt);
      if (state.flareTimer > 24 && state.player) {
        (state.entities || []).forEach(e => {
          if (!e || e.dead || e.isBoss || e.isElite || e.isDummy || e.sleeping || e.hackable) return;
          const sp = e.spec || (window.KNG.CREATURE_MAP && window.KNG.CREATURE_MAP[e.creatureId]);
          const sz = (sp && sp.sizeTier) || 2;
          const diet = (sp && sp.diet) || '';
          const isSmallCarnivore = sz <= 1 && (diet === 'carnivore' || diet === 'omnivore' || e.hostile || (sp && sp.hostile));
          if (!isSmallCarnivore) return;
          if (Math.hypot((e.x || 0) - state.player.x, (e.y || 0) - state.player.y) <= 240) {
            e.fleeTimer = Math.max(e.fleeTimer || 0, 1.5);
            e.provoked = 0;
            e.aiTarget = null;
          }
        });
      }
    }
    // Frenzy & secondary bio-skill cooldown ticks for all tamed pets
    (state.pets || []).forEach(pt => {
      if (pt.frenzyTimer > 0) pt.frenzyTimer = Math.max(0, pt.frenzyTimer - dt);
      if (pt.bioCd > 0) pt.bioCd = Math.max(0, pt.bioCd - dt);
      if (pt.atk2Cd > 0) pt.atk2Cd = Math.max(0, pt.atk2Cd - dt);
    });
    if (state.activePet) {
      const mspTick = window.KNG.CREATURE_MAP[state.activePet.creatureId];
      ensurePetStamina(state.activePet, mspTick);
      if (state.activePet.hitFlash > 0) state.activePet.hitFlash = Math.max(0, state.activePet.hitFlash - dt);
      if (state.activePet.lungeT > 0) state.activePet.lungeT = Math.max(0, state.activePet.lungeT - dt * 4.5);
      if (state.activePet.roarCd > 0) state.activePet.roarCd = Math.max(0, state.activePet.roarCd - dt);
      if (state.activePet.roarT > 0) state.activePet.roarT = Math.max(0, state.activePet.roarT - dt);
      if (state.activePet.specialCd > 0) state.activePet.specialCd = Math.max(0, state.activePet.specialCd - dt);
      if (state.mounted) {
        const mt = state.activePet;
        if ((mt.lastStaUseAt || -99) > state.time) mt.lastStaUseAt = -99;
        const sprintingM = !!(keys['ShiftLeft'] || keys['ShiftRight'] || state.sprintHold);
        if (state.flying) {
          // ARK rule: Flying mounts DO NOT regenerate STA mid-air; must land!
          const airDrain = (sprintingM ? 4.5 : 1.2) * getWorldRates().staminaDrain;
          mt.sta = Math.max(0, mt.sta - airDrain * dt);
          mt.lastStaUseAt = state.time;
          if (mt.sta <= 0.05) mt.staExhausted = true;
        } else if (sprintingM && !mt.staExhausted) {
          mt.sta = Math.max(0, mt.sta - 12 * getWorldRates().staminaDrain * dt);
          mt.lastStaUseAt = state.time;
          if (mt.sta <= 0.05) mt.staExhausted = true;
        } else if ((state.time - (mt.lastStaUseAt || -99)) >= 0.85 && mt.sta < mt.maxSta) {
          const mvMult = state.swimming ? 0.30 : (mt.moving ? 0.55 : 1.0);
          const stvMult = (mt.food || 0) <= 0 ? 0.25 : 1.0;
          const mGain = Math.min(mt.maxSta - mt.sta, mt.maxSta * 0.12 * mvMult * stvMult * dt);
          mt.sta += mGain;
          if (mGain > 0 && (mt.food || 0) > 0) mt.food = Math.max(0, (mt.food || 0) - (mGain / 10) * 0.10 * getWorldRates().hungerDrain);
          if (mt.staExhausted && mt.sta >= mt.maxSta * 0.15) mt.staExhausted = false;
        }
        tickPetSurvival(mt, mspTick, dt);
      } else {
        const mt = state.activePet;
        if ((mt.lastStaUseAt || -99) > state.time) mt.lastStaUseAt = -99;
        if ((state.time - (mt.lastStaUseAt || -99)) >= 0.85) {
          const mGain = Math.min(mt.maxSta - mt.sta, mt.maxSta * 0.12 * ((mt.food || 0) <= 0 ? 0.25 : 1.0) * dt);
          mt.sta += mGain;
          if (mGain > 0 && (mt.food || 0) > 0) mt.food = Math.max(0, (mt.food || 0) - (mGain / 10) * 0.10 * getWorldRates().hungerDrain);
          if (mt.staExhausted && mt.sta >= mt.maxSta * 0.15) mt.staExhausted = false;
        }
      }
    }
    (state.props || []).forEach(pr => {
      if (pr.shakeT > 0) pr.shakeT = Math.max(0, pr.shakeT - dt);
      if (pr.falling) {
        pr.falling.t += dt;
        if (pr.falling.t >= (pr.falling.dur || 0.25)) pr.falling = null;
      } else if (pr.hp <= 0 && pr.regrowAt > 0 && state.time >= pr.regrowAt && Math.hypot(p.x - pr.x, p.y - pr.y) >= 44) {
        pr.hp = pr.maxHp || 60; pr.regrowAt = 0;
      }
    });
    state.attackHold = attackHold;

    if (state.respawnTimer > 0) {
      if (window.KNG.ArkRespawnV212 && window.KNG.ArkRespawnV212.isActive && window.KNG.ArkRespawnV212.isActive()) {
        window.KNG.ArkRespawnV212.tick(dt, state);
        return;
      }
      state.respawnTimer -= dt;
      document.getElementById('respawn-sec').textContent = String(Math.max(1, Math.ceil(state.respawnTimer)));
      if (state.respawnTimer <= 0) {
        document.getElementById('respawn-overlay').classList.add('hidden');
        cleansePlayerStatuses({ refill: true, shield: 3.0 });
        p.food = Math.max(75, p.food);
        const dest = state.bedSpawn || { zoneId: 'camp', x: 1400, y: 1465 };
        enterZone(dest.zoneId, dest.x, dest.y, { isRespawn: true });
        toast('🛡️ Đã hồi sinh! Xóa sạch DoT & miễn nhiễm sát thương 3s.', 'good');
      }
      return;
    }

    // Periodic Quantum Supply Drop (every 5 minutes, first drop after 25s in field)
    state.supplyTimer = (state.supplyTimer === undefined ? 25 : state.supplyTimer) - dt;
    if (state.supplyTimer <= 0) { state.supplyTimer = 300; spawnSupplyDrop(); }

    // Sprint (+55% speed: Shift OR pushing left Joystick to outer rim!)
    const joySprint = joy.active && Math.hypot(joy.dx, joy.dy) >= 0.86;
    const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight'] || state.sprintHold || joySprint) && p.sta > 4 && !p.staExhausted;
    const jbEl = document.getElementById('joystick-base');
    if (jbEl) jbEl.classList.toggle('sprinting', sprinting && joySprint);
    const bSpr = document.getElementById('btn-sprint');
    if (bSpr) bSpr.classList.toggle('active', sprinting);

    const curWaterDepth = (!zone.isLava && !zone.isSky) ? getWaterDepthAt(zone, p.x, p.y) : 0;
    const inWaterNow = !state.flying && curWaterDepth >= 1;
    const armObj = window.KNG.ARMORS.find(a => a.id === p.armorId);
    const hasFlippers = (state.inv.flippers || 0) > 0;
    const activeMountSpec = (state.mounted && state.activePet) ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
    const isWaterMount = !!(activeMountSpec && (isPureAquaticSpecies(activeMountSpec) || isAmphibiousSpecies(activeMountSpec) || activeMountSpec.habitat === 'water'));
    const isFlyMount = !!(activeMountSpec && activeMountSpec.habitat === 'air');
    // Strict diving auto-surface & dry-land lock:
    if (state.diving && !canDiveAt(zone, p.x, p.y)) {
      state.diving = false;
      p.elev = 0;
      toast(curWaterDepth >= 1 ? '🌊 Đã tự động ngoi lên mặt nước (vùng nước nông)!' : '🏖 Đã lên bờ khô ráo!', 'info');
    }
    // Flyer touching deep water: forbid diving, auto-takeoff if stamina available else dismount (ARK rule)
    if (isFlyMount && !state.flying && curWaterDepth >= 2) {
      if ((state.activePet.sta || 0) > 10 && !zone.isCave) {
        state.flying = true;
        toast('🪽 Thú bay tự cất cánh khỏi mặt nước sâu!', 'info');
      } else {
        dismountCreature();
        toast('⚠ Thú bay kiệt sức trên nước sâu — đã hất xuống yên!', 'bad');
      }
    }
    state.swimming = inWaterNow && !state.diving && !isWaterMount;
    if (!inWaterNow && !state.diving) {
      p.waterSinkY = (p.waterSinkY || 0) * Math.max(0, 1 - dt * 12);
      if (Math.abs(p.waterSinkY) < 0.15) p.waterSinkY = 0;
    }
    const isMovingNow = Math.hypot(p.vx || 0, p.vy || 0) > 8;
    const tr = p.armorTraits || {};
    const hasDivingGear = p.armorId === 'diving_suit' || !!(armObj && armObj.waterStaMult) || (tr.waterStaMult !== undefined && tr.waterStaMult < 1);
    const effSwimMult = tr.swimMult || (armObj && armObj.swimMult) || 0;
    const effWaterStaMult = (tr.waterStaMult !== undefined && tr.waterStaMult < 1) ? tr.waterStaMult : (armObj && armObj.waterStaMult ? armObj.waterStaMult : 1);
    const swimMult = !inWaterNow ? 1.0 : isWaterMount ? 1.35 : (effSwimMult > 0 ? effSwimMult : hasFlippers ? 1.0 : 0.45);
    const waterStaDrain = !state.swimming ? 0
      : !isMovingNow ? ((hasFlippers || hasDivingGear) ? 0.3 : 0.8)
      : sprinting ? (hasFlippers ? 2.6 : (hasDivingGear ? 5.2 * effWaterStaMult : 5.5))
      : (hasDivingGear ? 3.2 * effWaterStaMult : (hasFlippers ? 1.6 : 3.5));

    // Deep-Sea Oxygen (O2) management (3.5/s drain, drowning = 5% maxHp + 4/s, surface regen = 25% maxOxy/s)
    const wOxy = getWeapon();
    p.maxOxy = Math.max(100, p.maxOxy || 100);
    if (p.oxy === undefined) p.oxy = p.maxOxy;
    const infOxy = p.armorId === 'diving_suit' || p.armorId === 'quantum_armor' || !!tr.infOxy || !!(armObj && armObj.infOxy) || !!(wOxy && wOxy.infOxy);
    if (state.diving) {
      if (Math.random() < 0.08) spawnParticles(p.x + (Math.random() - 0.5) * 14, p.y - 18, 'bubble', 1, '#c8f8ff');
      if (infOxy) p.oxy = p.maxOxy;
      else {
        p.oxy = Math.max(0, p.oxy - 3.5 * dt);
        if (p.oxy <= 0) {
          const dRate = 0.05 * p.maxHp + 4;
          p.hp = Math.max(0, p.hp - dRate * dt);
          p.drownFxT = (p.drownFxT || 0) - dt;
          if (p.drownFxT <= 0) {
            p.drownFxT = 1.5;
            floater(p.x, p.y - 42, `🫧 -${Math.round(dRate)} Ngạt nước!`, '#5ef2ff');
            const vig = document.getElementById('starvation-vignette');
            if (vig) { vig.classList.add('pulse'); setTimeout(() => vig.classList.remove('pulse'), 420); }
          }
          if (p.hp <= 0) triggerDeathRespawn();
        }
      }
    } else {
      p.oxy = Math.min(p.maxOxy, p.oxy + 0.25 * p.maxOxy * dt);
    }

    // Streamlined ARK Survival: Food-costing HP/STA regen, HoT, Exhaustion & Starvation HP Drain!
    if (state.gmGodMode) { p.hp = p.maxHp; p.sta = p.maxSta; p.food = p.maxFood; p.oxy = 100; p.staExhausted = false; p.torpor = 0; }
    const coldProtected = (p.coldResist || 0) >= 50 || !!(p.armorTraits && p.armorTraits.frostImmune);
    const coldZone = zone && zone.id === 'snow_peaks' && !coldProtected;
    // Passive hunger drain (idle slow, walk medium, sprint/combat/cold faster)
    const wRatesStep = getWorldRates();
    const wHungerDrain = wRatesStep.hungerDrain;
    const wStaDrain = wRatesStep.staminaDrain;
    const passiveFoodDrain = ((sprinting || p.atkCd > 0 || coldZone) ? 0.48 : (isMovingNow ? 0.22 : 0.10)) * wHungerDrain;
    if (!state.gmGodMode && wHungerDrain > 0) p.food = Math.max(0, (p.food === undefined ? p.maxFood : p.food) - passiveFoodDrain * dt);

    // Smooth HoT (Healing over Time from food & potions)
    if (Array.isArray(p.hotList) && p.hotList.length) {
      for (let i = p.hotList.length - 1; i >= 0; i--) {
        const h = p.hotList[i];
        const amt = Math.min(h.rem, h.rate * dt);
        h.rem -= amt;
        p.hp = Math.min(p.maxHp, p.hp + amt);
        if (h.rem <= 0.05) p.hotList.splice(i, 1);
      }
    }

    // Track stamina expenditure & exhaustion lock (<0 -> must recover to 15% to sprint again)
    if ((p.lastStaUseAt || -99) > state.time) p.lastStaUseAt = -99;
    if ((p.lastDamagedAt || -99) > state.time) p.lastDamagedAt = -99;
    const isStarving = (p.food || 0) <= 0 && wHungerDrain > 0;
    if (sprinting && !p.staExhausted && !state.swimming) {
      p.sta = Math.max(0, p.sta - 14 * wStaDrain * dt);
      p.lastStaUseAt = state.time;
      if (p.sta <= 0.05 && wStaDrain > 0) p.staExhausted = true;
    } else if (state.swimming) {
      p.sta = Math.max(0, p.sta - waterStaDrain * wStaDrain * dt);
      p.lastStaUseAt = state.time;
      if (p.sta <= 0.05 && wStaDrain > 0) p.staExhausted = true;
    } else if ((state.time - (p.lastStaUseAt || -99)) >= 0.85 && p.sta < p.maxSta) {
      const stateMult = state.sitting ? 1.45 : (!isMovingNow ? 1.0 : 0.55);
      const starveMult = isStarving ? 0.25 : 1.0;
      const staGain = Math.min(p.maxSta - p.sta, p.maxSta * 0.12 * stateMult * starveMult * dt);
      p.sta += staGain;
      if (!isStarving && staGain > 0 && !state.gmGodMode && wHungerDrain > 0) p.food = Math.max(0, p.food - (staGain / 10) * 0.10 * wHungerDrain);
      if (p.staExhausted && p.sta >= p.maxSta * 0.15) p.staExhausted = false;
    }

    // Natural HP Regen (only after 6s without taking damage, food > 0 AND oxy > 0; costs 0.15 Food per 1 HP!)
    if (!isStarving && (p.oxy || 0) > 0 && p.hp < p.maxHp && (state.time - (p.lastDamagedAt || -99)) >= 6.0) {
      const hpGain = Math.min(p.maxHp - p.hp, p.maxHp * 0.01 * dt);
      const foodCost = hpGain * 0.15 * wHungerDrain;
      if (p.food >= foodCost || state.gmGodMode || wHungerDrain <= 0) {
        p.hp += hpGain;
        if (!state.gmGodMode && wHungerDrain > 0) p.food = Math.max(0, p.food - foodCost);
      }
    }

    // Starvation HP Drain & Torpor buildup (food === 0)
    if (isStarving && !state.gmGodMode) {
      const starveDmg = (0.012 * p.maxHp + 1.5) * dt;
      p.hp = Math.max(0, p.hp - starveDmg);
      p.torpor = Math.min(100, (p.torpor || 0) + 1.8 * dt);
      p.starveTickCd = (p.starveTickCd === undefined ? 0 : p.starveTickCd) - dt;
      if (p.starveTickCd <= 0) {
        p.starveTickCd = 1.5;
        floater(p.x, p.y - 40, `-${Math.max(1, Math.round((0.012 * p.maxHp + 1.5) * 1.5))} Đói`, '#ff7442');
        const vig = document.getElementById('starvation-vignette');
        if (vig) { vig.classList.add('pulse'); setTimeout(() => vig.classList.remove('pulse'), 320); }
      }
      if (p.hp <= 0) triggerDeathRespawn();
    } else if (p.torpor > 0) {
      p.torpor = Math.max(0, p.torpor - 4.0 * dt);
    }

    // Live 120ms Right-Pane ARK Stat Sheet updater (zero DOM rebuild!) + 1s bio_hatchery countdown
    state.liveStatCd = (state.liveStatCd || 0) - dt;
    if (state.liveStatCd <= 0 && (currentModal === 'bag' || currentModal === 'pet_detail' || currentModal === 'dino_inv' || currentModal === 'bio_hatchery')) {
      state.liveStatCd = currentModal === 'bio_hatchery' ? 0.5 : 0.12;
      updateLiveStatsPane();
    }

    // 6-DoT player tick + Environmental Hazards & Dynamic Thunderstorm Warnings
    tickStatuses(p, dt, true);
    const LAVA_IMMUNE_SPECIES = (window.KNG._lavaImmuneSpecies || (window.KNG._lavaImmuneSpecies = new Set(['lava_beetle', 'fire_drake', 'phoenix', 'boss_ignis_rex'])));
    const onLavaNow = !!(zone && zone.isLava && !state.flying && !state.diving && isInWater(zone, p.x, p.y));
    const mountLavaImmune = !!(state.mounted && state.activePet && (
      LAVA_IMMUNE_SPECIES.has(state.activePet.creatureId) ||
      state.activePet.element === 'fire' ||
      state.activePet.elem === 'fire'
    ));
    if (onLavaNow) {
      if (Math.random() < 0.45) {
        spawnParticles(p.x + (Math.random() - 0.5) * 18, p.y + 8, 'dot', 1, Math.random() < 0.5 ? '#ff5e1f' : '#ffb838');
      }
      state.lavaTickCd = (state.lavaTickCd === undefined ? 0.15 : state.lavaTickCd) - dt;
      if (state.lavaTickCd <= 0) {
        state.lavaTickCd = 0.5;
        if (state.mounted && state.activePet) {
          if (!mountLavaImmune && !state.gmGodMode) {
            const mt = state.activePet;
            const mDmg = Math.max(4, Math.round((mt.maxHp || 100) * 0.035));
            mt.hp = Math.max(0, (mt.hp || 0) - mDmg);
            mt.hitFlash = 0.14;
            mt.lastDamagedAt = state.time;
            applyStatus(mt, 'burn', 1);
            spawnParticles(p.x, p.y + 4, 'dot', 5, '#ff5e1f');
            floater(p.x, p.y - 44, `-${mDmg} 🔥 Dung Nham`, '#ff7b2e');
            if (mt.hp <= 0) {
              state.mounted = false;
              toast(`🔥 ${mt.name} đã kiệt sức vì dung nham!`, 'bad');
            }
          }
        } else if (!isPlayerImmune() && !state.gmGodMode) {
          const lDmg = Math.max(3, Math.round((p.maxHp || 100) * 0.035));
          wearEquippedArmor(lDmg);
          p.hp = Math.max(0, p.hp - lDmg);
          p.hitFlash = 0.14;
          p.lastDamagedAt = state.time;
          state.playerHurtTimer = 6;
          applyStatus(p, 'burn', 1);
          if (window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.vibrate) window.KNG.ArkSurvivalV220.vibrate('lava');
          spawnParticles(p.x, p.y + 4, 'dot', 5, '#ff5e1f');
          floater(p.x, p.y - 40, `-${lDmg} 🔥 Dung Nham`, '#ff7b2e');
          if (p.hp <= 0) triggerDeathRespawn();
        }
      }
    } else {
      state.lavaTickCd = 0.15;
    }
    state.envHazardCd = (state.envHazardCd || 2.5) - dt;
    if (getWorldSettings().harshWeather && state.envHazardCd <= 0 && !zone.safeZone && !zone.isCave) {
      state.envHazardCd = 3.2;
      const nearFire = (state.builds[state.zoneId] || []).some(b => (b.type === 'campfire' || (b.type === 'standing_torch' && b.lit !== false)) && Math.hypot(b.x - p.x, b.y - p.y) < 160);
      const poisonProtected = !!((p.armorTraits && p.armorTraits.poisonImmune) || (p.totalArmor || 0) >= 65);
      const frostProtected = (p.coldResist || 0) >= 50 || !!(p.armorTraits && p.armorTraits.frostImmune);
      if (zone.id === 'swamp' && !poisonProtected) applyStatus(p, 'poison', 1);
      else if (zone.id === 'snow_peaks' && !nearFire && !frostProtected) applyStatus(p, 'frost', 1);
    }
    if (getWorldSettings().harshWeather && !state.diving && state.weather === 'storm' && !zone.safeZone && !zone.isCave) {
      state.lightningCd = (state.lightningCd || 5) - dt;
      if (state.lightningCd <= 0) {
        state.lightningCd = 5.5 + Math.random() * 4;
        if (!state.lightningWarnings) state.lightningWarnings = [];
        state.lightningWarnings.push({ x: p.x + (Math.random() - 0.5) * 280, y: p.y + (Math.random() - 0.5) * 220, r: 58, timer: 1.5, maxTimer: 1.5 });
      }
    }
    for (let i = (state.lightningWarnings || []).length - 1; i >= 0; i--) {
      const lw = state.lightningWarnings[i]; lw.timer -= dt;
      if (lw.timer <= 0) {
        state.fx.push({ line: true, x: lw.x, y: lw.y - 340, tx: lw.x, ty: lw.y, color: '#fff9b0', lineW: 6, life: 0.25, maxLife: 0.25 });
        state.fx.push({ x: lw.x, y: lw.y, r: lw.r, color: '#ffe545', lineW: 4, life: 0.35, maxLife: 0.35 });
        state.camShake = Math.max(state.camShake || 0, 0.28);
        if (Math.hypot(p.x - lw.x, p.y - lw.y) < lw.r && !isPlayerImmune()) {
          applyStatus(p, 'shock', 1);
          const dmg = isTargetWet(p.x, p.y) ? 38 : 24;
          wearEquippedArmor(dmg);
          p.hp -= dmg; p.lastDamagedAt = state.time; floater(p.x, p.y - 40, `⚡SÉT -${dmg}`, '#ffe545');
          if (p.hp <= 0) triggerDeathRespawn();
        }
        state.lightningWarnings.splice(i, 1);
      }
    }

    // Camp Command Tent heal bonus + placed Field Campfire heal (reduced 30% if poisoned!)
    const healMult = p.statusEffects && p.statusEffects.poison ? 0.7 : 1.0;
    if (state.zoneId === 'camp') {
      const tLv = (state.campLevels && state.campLevels.tent) || 1;
      p.hp = Math.min(p.maxHp, p.hp + (4 + tLv * 2) * healMult * dt);
      p.sta = Math.min(p.maxSta, p.sta + (6 + tLv * 2) * dt);
    }
    (state.builds[state.zoneId] || []).forEach(b => {
      if (b.type === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 105) p.hp = Math.min(p.maxHp, p.hp + 12 * healMult * dt);
    });

    // Engineer deployable turrets
    for (let i = state.turrets.length - 1; i >= 0; i--) {
      const tr = state.turrets[i]; tr.life -= dt; tr.cd -= dt;
      if (tr.cd <= 0) {
        const tgt = state.entities.find(e => !e.dead && Math.hypot(e.x - tr.x, e.y - tr.y) < 280);
        if (tgt) {
          tr.cd = 0.55;
          const a = Math.atan2(tgt.y - tr.y, tgt.x - tr.x);
          state.projectiles.push({ x: tr.x, y: tr.y, vx: Math.cos(a) * 650, vy: Math.sin(a) * 650, life: 0.6, dmg: 22 + p.lv * 1.4, color: '#2ae8ff', radius: 4 });
        }
      }
      if (tr.life <= 0) state.turrets.splice(i, 1);
    }

    if (weaponCtrl) {
      const wNow = getWeapon();
      weaponCtrl.onSwitchWeapon(wNow.id);
      weaponCtrl.update(dt, wNow.id, wNow, getInvAmmoAdapter(wNow));
      state.reloadState = weaponCtrl.getHudState(wNow.id, wNow, getInvAmmoAdapter(wNow));
    }
    let ix = 0, iy = 0;
    if (keys[getBind('up')] || keys['ArrowUp']) iy -= 1;
    if (keys[getBind('down')] || keys['ArrowDown']) iy += 1;
    if (keys[getBind('left')] || keys['ArrowLeft']) ix -= 1;
    if (keys[getBind('right')] || keys['ArrowRight']) ix += 1;
    if (joy.active) { ix = joy.dx; iy = joy.dy; }
    if (tapAim) {
      tapAim.doubleTapAttackEnabled = !(state.settings && state.settings.doubleTapAttack === false);
      const aimRes = tapAim.update(dt, p.x, p.y, screenToWorld, !!(state.attackAim && state.attackAim.dragged));
      if (aimRes.hasAim) {
        p.aimAngle = aimRes.angle;
        p.faceX = Math.cos(aimRes.angle) >= 0 ? 1 : -1;
        p.dir = aimRes.dir || p.dir;
      }
      state.tapAim = tapAim;
      state.worldToScreen = worldToScreen;
      state.tapMoveTarget = null;
    } else if (touchNav) {
      if (Math.abs(ix) > 0.05 || Math.abs(iy) > 0.05) {
        touchNav.cancel();
      } else if (touchNav.active) {
        const mv = touchNav.getMoveVector(p.x, p.y, dt);
        if (mv.active) {
          ix = mv.dx; iy = mv.dy;
          p.aimAngle = Math.atan2(iy, ix);
          p.faceX = ix >= 0 ? 1 : -1;
        }
      }
      state.tapMoveTarget = touchNav.target;
    }

    if (state.autoHunt && Math.abs(ix) < 0.05 && Math.abs(iy) < 0.05) {
      let best = null, bd = 9999;
      state.entities.forEach(e => { if (!e.dead && !e.sleeping && !e.hackable) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } } });
      if (best) {
        p.aimAngle = Math.atan2(best.y - p.y, best.x - p.x); p.faceX = best.x >= p.x ? 1 : -1;
        if (bd > Math.min(getWeapon().range * 0.78, 220)) { ix = Math.cos(p.aimAngle); iy = Math.sin(p.aimAngle); }
        else performAttack();
      }
    }

    // ===== v1.5.0: FULL RIDER WEIGHT (INV + GEAR) ON MOUNT & ARK ENCUMBRANCE (75/85/100%) =====
    const pCurW = _arkWS ? _arkWS.getPlayerTotalWeightARK(p, state.inv) : window.KNG.Taming.getInvWeight(state.inv);
    const pMaxW = window.KNG.Taming.getPlayerMaxWeight(p) + getBestiaryBonuses().weightBonus;
    let enc = { level: 'normal', ratio: 0, speedMult: 1.0, canSprint: true, canFly: true, label: '' };
    const getEnc = (_arkWS && _arkWS.getEncumbranceStateARK) ? _arkWS.getEncumbranceStateARK : (_u143 && _u143.getEncumbranceState ? _u143.getEncumbranceState : null);
    if (getEnc) {
      if (state.mounted && state.activePet) {
        const wb = _arkWS ? _arkWS.getMountWeightBreakdownARK(state.activePet, p, state.inv, true)
          : { totalWeight: window.KNG.Taming.getInvWeight(state.activePet.inv, state.activePet.creatureId) + pCurW, maxWeight: getEffectivePetMaxWeight(state.activePet) };
        state.mountWeightInfo = wb;
        enc = getEnc(wb.totalWeight, wb.maxWeight);
      } else {
        state.mountWeightInfo = null;
        enc = getEnc(pCurW, pMaxW);
      }
    }
    state.encumbrance = enc;
    if (state.flying && !enc.canFly) {
      state.flying = false;
      toast('⚖️ Quá tải — Thú bay không thể giữ độ cao!', 'bad');
    }
    if (state.windedTimer > 0) state.windedTimer = Math.max(0, state.windedTimer - dt);
    const curStaCheck = (state.mounted && state.activePet) ? (state.activePet.sta || 0) : p.sta;
    if (curStaCheck <= 0 && (state.windedTimer || 0) <= 0) {
      state.windedTimer = 2.5;
      floater(p.x, p.y - 46, '😮‍💨 Hụt hơi!', '#ffd37a');
      if (state.flying) {
        state.flying = false;
        toast('🪽 Thú bay cạn Thể lực — Đang hạ cánh khẩn cấp!', 'bad');
      }
    }
    const windedMult = (state.windedTimer > 0) ? 0.65 : 1.0;
    const len = Math.hypot(ix, iy); if (len > 1) { ix /= len; iy /= len; }
    // ARK/Minecraft Sneak-Walk: Z toggles crouch-walk (55% speed, 360°); Sprint/Dash cancels!
    const effSprint = !!(sprinting && enc.canSprint && !(state.windedTimer > 0));
    if (effSprint && len > 0.15 && state.sitting) state.sitting = false;
    state.sprinting = !!(effSprint && len > 0.2 && !state.sitting);
    const sneakMult = state.sitting ? (0.55 * (1 + ((armObj && armObj.sneakSpdBonus) || 0))) : 1.0;
    const frostSlow = p.statusEffects && p.statusEffects.frost ? 0.65 : 1.0;
    const sadKey = getActiveSaddleKey();
    const mountSpdSub = (sadKey && hasSub(sadKey, 'mount_spd')) ? 1.18 : 1.0;
    const mountSpecNow = state.mounted && state.activePet ? window.KNG.CREATURE_MAP[state.activePet.creatureId] : null;
    const spSpd = mountSpecNow && window.KNG.getSpeciesSpeeds ? window.KNG.getSpeciesSpeeds(mountSpecNow) : null;
    const canClimbNow = !!(mountSpecNow && window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(mountSpecNow));
    const climbSpdMult = state.climbing ? 0.85 : 1.0;
    let mountSpdMult = 1.0;
    if (state.mounted && spSpd) {
      if (state.flying) mountSpdMult = spSpd.flyMult * (sprinting ? 1.25 : 1.0) * mountSpdSub;
      else if (inWaterNow) mountSpdMult = spSpd.waterMult * (sprinting ? 1.25 : 1.0) * mountSpdSub;
      else mountSpdMult = (sprinting ? spSpd.sprintMult : spSpd.walkMult) * mountSpdSub;
    } else if (sprinting) {
      mountSpdMult = 1.55;
    }
    const starveSpdMult = ((p.food || 0) <= 0 && !state.gmGodMode) ? 0.85 : 1.0;
    const lavaSlowMult = (onLavaNow && !mountLavaImmune) ? 0.76 : 1.0;
    const spd = p.spd * starveSpdMult * lavaSlowMult * sneakMult * climbSpdMult * frostSlow * enc.speedMult * windedMult * (state.mounted ? 1 : swimMult) * mountSpdMult * (p.speedBuff > 0 ? 1.4 : 1) * (state.gmSpeed3x ? 3.0 : 1);
    p.vx = ix * spd; p.vy = iy * spd;
    if (len > 0.15) {
      if (Math.abs(ix) >= Math.abs(iy)) { p.dir = ix > 0 ? 'right' : 'left'; p.faceX = ix > 0 ? 1 : -1; }
      else p.dir = iy > 0 ? 'down' : 'up';
    }
    if (state.sprinting && Math.random() < 0.34) {
      const dustCol = zone.id === 'snow_peaks' ? '#e6f5ff' : zone.id === 'beach' ? '#f0d99e' : zone.id === 'volcano_ash' ? '#6e5249' : (state.swimming ? '#c8f8ff' : '#c9b88e');
      spawnParticles(p.x + (Math.random() - 0.5) * 10, p.y + 10, 'dot', 1, dustCol);
      if (Math.random() < 0.32) {
        state.fx.push({ line: true, x: p.x - ix * 16 + (Math.random() - 0.5) * 18, y: p.y - 8 + (Math.random() - 0.5) * 14, tx: p.x - ix * 38, ty: p.y - 8, color: 'rgba(255,255,255,0.55)', lineW: 1.5, life: 0.14, maxLife: 0.14 });
      }
    }
    if (Math.abs(ix) > 0.1) p.faceX = ix > 0 ? 1 : -1;
    if (len > 0.15 && !state.autoHunt && !(state.qAiming && state.qAiming.active) && !(state.attackAim && state.attackAim.dragged)) p.aimAngle = Math.atan2(iy, ix);

    if (state.tpPassThroughTimer > 0) state.tpPassThroughTimer = Math.max(0, state.tpPassThroughTimer - dt);
    if (state.mounted && state.activePet && len > 0.1) {
      if (_p1 && _p1.PetStateGuards) _p1.PetStateGuards.wakePet(state.activePet);
      else { state.activePet.resting = false; state.activePet.sleeping = false; }
    }
    let stepDx = p.vx * dt, stepDy = p.vy * dt;
    // Ease-Out Burst Dash (0.12s fast burst -> 0.08s smooth deceleration + 3 afterimage ghosts!)
    if (state.dashState && state.dashState.t > 0) {
      const ds = state.dashState;
      ds.t = Math.max(0, ds.t - dt);
      const elapsed = ds.maxT - ds.t;
      const dSpd = elapsed < 0.12 ? 640 : 640 - ((elapsed - 0.12) / 0.08) * 460;
      stepDx = Math.cos(ds.ang) * dSpd * dt;
      stepDy = Math.sin(ds.ang) * dSpd * dt;
      ds.ghostCd = (ds.ghostCd || 0) - dt;
      if (ds.ghostCd <= 0) {
        ds.ghostCd = 0.055;
        if (!state.afterimages) state.afterimages = [];
        state.afterimages.push({ x: p.x, y: p.y, dir: p.dir || 'down', heroId: p.heroId, life: 0.22, maxLife: 0.22 });
      }
      if (ds.t <= 0) state.dashState = null;
    }

    const pElevBefore = getElevationAt(zone, p.x, p.y);
    const pOnRamp = !!(state.terrain && state.terrain.isRamp && state.terrain.isRamp(p.x, p.y));
    const aheadX = p.x + Math.cos(p.aimAngle || 0) * 32, aheadY = p.y + Math.sin(p.aimAngle || 0) * 32;
    const downhillBoost = (pOnRamp && getElevationAt(zone, aheadX, aheadY) < pElevBefore) ? 1.12 : 1.0;
    const isPureAqMount = !!(state.mounted && activeMountSpec && isPureAquaticSpecies(activeMountSpec));
    const pMoveOpts = {
      flying: state.flying,
      canClimb: canClimbNow,
      pureAquatic: isPureAqMount,
      edgeGuard: !!(state.sitting && !state.flying && !state.diving),
      radius: state.mounted ? 15 : 14
    };
    const mv = moveWithSlide(zone, p.x, p.y, stepDx * downhillBoost, stepDy * downhillBoost, pMoveOpts);
    const prevPX = p.x, prevPY = p.y;
    p.x = mv.x; p.y = mv.y;
    // Auto-Unstuck guard: if trapped inside obstacle/cliff/waypoint > 0.25s, smoothly slide out to nearest free point
    if (!state.flying && !state.diving && !(state.tpPassThroughTimer > 0) && !(state.respawnTimer > 0)) {
      if (collidesAt(zone, p.x, p.y, pMoveOpts).hit) {
        state._stuckTimer = (state._stuckTimer || 0) + dt;
        if (state._stuckTimer >= 0.25) {
          const radii = [18, 32, 48, 68, 92, 116, 140];
          let freed = false;
          for (let ri = 0; ri < radii.length && !freed; ri++) {
            const rad = radii[ri];
            for (let ai = 0; ai < 16; ai++) {
              const ang = (ai / 16) * Math.PI * 2;
              const cand = clampToPlayable(zone, p.x + Math.cos(ang) * rad, p.y + Math.sin(ang) * rad);
              if (!collidesAt(zone, cand.x, cand.y, pMoveOpts).hit) {
                p.x = cand.x; p.y = cand.y;
                if (state.mounted && state.activePet) { state.activePet.x = cand.x; state.activePet.y = cand.y; }
                freed = true;
                break;
              }
            }
          }
          state._stuckTimer = 0;
        }
      } else {
        state._stuckTimer = 0;
      }
    } else {
      state._stuckTimer = 0;
    }
    // Safety snap guard if a Pure Aquatic mount ever ends up on dry land
    if (isPureAqMount && !state.diving && state.terrain && state.terrain.getWaterDepth && state.terrain.getWaterDepth(p.x, p.y) < 1 && state.terrain.findNearestDeepWater) {
      const dw = state.terrain.findNearestDeepWater(p.x, p.y, 800);
      if (dw) { p.x = dw.x; p.y = dw.y; }
    }
    state.climbing = !state.flying && !!mv.climbing;
    // Absolute Hard-Sync: when mounted, player & mount share identical position, facing, elevation & zone!
    if (state.mounted && state.activePet) {
      state.activePet.x = p.x;
      state.activePet.y = p.y;
      state.activePet.dir = p.dir;
      state.activePet.faceX = p.faceX;
      state.activePet.zoneId = state.zoneId;
      state.activePet.moving = Math.hypot(p.vx || 0, p.vy || 0) > 6;
    }
    // One-Way +1 Step-Up hop & Downhill Ledge Drop Parabola!
    const pElevAfter = getElevationAt(zone, p.x, p.y);
    if (!state.flying && !state.diving && !p.ledgeDrop && pElevAfter === pElevBefore + 1) {
      p.ledgeDrop = { t: 0, dur: 0.14, peakZ: 8, drop: 0 };
    } else if (!state.flying && !state.diving && !p.ledgeDrop && pElevAfter < pElevBefore && pElevBefore >= 1 && state.terrain && !state.terrain.isRamp(p.x, p.y) && !state.terrain.isRamp(prevPX, prevPY)) {
      const drop = pElevBefore - pElevAfter;
      p.ledgeDrop = { t: 0, dur: Math.min(0.35, 0.22 + (drop - 1) * 0.065), peakZ: 14 + drop * 10, drop };
    }
    if (p.ledgeDrop) {
      p.ledgeDrop.t += dt;
      const pr = Math.min(1, p.ledgeDrop.t / p.ledgeDrop.dur);
      p.dropZ = 4 * p.ledgeDrop.peakZ * pr * (1 - pr);
      if (pr >= 1) {
        const dropAmt = p.ledgeDrop.drop;
        p.dropZ = 0; p.ledgeDrop = null;
        spawnParticles(p.x, p.y + 8, 'dot', 8, zone.id === 'snow_peaks' ? '#e6f5ff' : '#d6c19e');
        if (dropAmt >= 3 && !canClimbNow && !state.flying && !isPlayerImmune()) {
          const fd = Math.max(4, Math.round(p.maxHp * 0.07));
          p.hp = Math.max(1, p.hp - fd);
          state.camShake = Math.max(state.camShake || 0, 0.18);
          floater(p.x, p.y - 40, `-${fd} Chấn động đáp`, '#ffb866');
        }
      }
    } else { p.dropZ = 0; }
    // Mounted Apex/Boss environment bulldozing (active on sprint/charge, rustle on calm walk)
    if (state.mounted && state.activePet && !state.flying) {
      const mSpNow = window.KNG.CREATURE_MAP[state.activePet.creatureId];
      tryDestroyEnvProps(p, mSpNow, { active: !!(state.sprinting || p.chargeState), fromPlayerMount: true, radius: p.chargeState ? 62 : 46 });
    }
    // Player-mount Physics Charge impulse
    if (p.chargeState) {
      tickFriendlyCharge(p, zone, dt, { flying: state.flying, canClimb: canClimbNow });
    }

    // Frame-rate-independent Camera Lerp (identical smoothness at 60Hz, 120Hz & 240Hz!)
    const camAlpha = 1 - Math.pow(0.001, dt);
    state.camX += (p.x - state.camX) * camAlpha;
    state.camY += (p.y - state.camY) * camAlpha;
    clampCamera(zone);
    if (state.equippedSnare && ((state.inv[state.equippedSnare] || 0) <= 0 || state.mounted)) {
      clearEquippedSnare();
    }
    if (state.equippedSnare && state.snareCharging) {
      state.snareCharge = Math.min(1.0, (Number(state.snareCharge) || 0) + dt / 1.4);
    }
    if (state.equippedSnare && joy.active && Math.hypot(joy.dx, joy.dy) > 0.12 && !(state.attackAim && state.attackAim.dragged)) {
      p.aimAngle = Math.atan2(joy.dy, joy.dx);
      p.faceX = joy.dx >= 0 ? 1 : -1;
      p.dir = Math.abs(joy.dx) >= Math.abs(joy.dy) ? (joy.dx >= 0 ? 'right' : 'left') : (joy.dy >= 0 ? 'down' : 'up');
    }
    checkEdgeTransition(zone, p);
    if (attackHold && !state.equippedSnare) performAttack();

    // Clear global whistleTarget lock immediately if target died/slept/expired
    if (state.whistleTarget) {
      const wtRef = state.whistleTarget.ref;
      if (!wtRef || wtRef.dead || wtRef.sleeping || wtRef.hackable || wtRef.submitting || state.whistleTarget.until <= state.time) {
        state.whistleTarget = null;
      }
    }
    // All Tamed Pets currently in this zone: Aggressive/Defensive Chase AI + Leash + Smart Teleport + Follow/Stay/Wander + Breeding!
    const isValidPetEnemy = (ent) => !!(ent && !ent.dead && !ent.sleeping && !ent.hackable && !ent.submitting && (state.entities || []).includes(ent));
    const petsHere = (state.pets || []).filter(pt => pt.zoneId === state.zoneId);
    petsHere.forEach(pet => {
      if (state.mounted && state.activePet && state.activePet.uid === pet.uid) return;
      const spEarly = window.KNG.CREATURE_MAP[pet.creatureId] || { sizeTier: 2, habitat: pet.habitat || 'land' };
      unstickPetFromBuildings(pet, zone, spEarly);
      if (pet.sleeping || pet.isSleeping) { clearSleepCombatState(pet); pet.whistleTarget = null; return; }
      const sp = window.KNG.CREATURE_MAP[pet.creatureId] || { sizeTier: 2, habitat: pet.habitat || 'land' };
      const moveMode = pet.moveMode || 'follow';
      const stance = pet.combatStance || 'neutral';
      const fDistObj = window.KNG.Taming.FOLLOW_DISTS.find(x => x.id === (pet.followDist || 'med')) || { px: 96 };
      if (pet.hitFlash > 0) pet.hitFlash = Math.max(0, pet.hitFlash - dt);
      if (pet.roarT > 0) pet.roarT = Math.max(0, pet.roarT - dt);
      if (pet.roarCd > 0) pet.roarCd = Math.max(0, pet.roarCd - dt);
      if (pet.lungeT > 0) pet.lungeT = Math.max(0, pet.lungeT - dt * 4.5);
      pet.atkCd = Math.max(0, (pet.atkCd || 0) - dt);
      pet.aiScanCd = (pet.aiScanCd || 0) - dt;
      pet.moving = false;
      if (pet.chargeState) {
        tickFriendlyCharge(pet, zone, dt, { flying: pet.habitat === 'air', canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)) });
        return;
      }

      // Clear invalid/KO/dead targets immediately (protect taming effectiveness!)
      if (pet.whistleTarget && !isValidPetEnemy(pet.whistleTarget)) {
        pet.whistleTarget = null;
        pet.aiTarget = null;
        pet.combatTarget = null;
      }
      if (pet.aiTarget && pet.aiTarget.ref && !isValidPetEnemy(pet.aiTarget.ref)) {
        pet.aiTarget = null;
        pet.combatTarget = null;
      }
      if (pet.combatTarget && !isValidPetEnemy(pet.combatTarget)) pet.combatTarget = null;
      if (stance === 'passive') { pet.combatTarget = null; pet.whistleTarget = null; pet.aiTarget = null; }
      else if (pet.whistleTarget && isValidPetEnemy(pet.whistleTarget)) {
        pet.combatTarget = pet.whistleTarget;
      }

      // Safety leash: stop chasing too far from owner/anchor
      if (pet.combatTarget) {
        if (moveMode === 'follow' && Math.hypot(pet.x - p.x, pet.y - p.y) > 750) pet.combatTarget = null;
        else if ((moveMode === 'stay' || moveMode === 'wander') && Math.hypot(pet.x - (pet.anchorX !== undefined ? pet.anchorX : pet.x), pet.y - (pet.anchorY !== undefined ? pet.anchorY : pet.y)) > 600) pet.combatTarget = null;
      }

      // Throttled 0.2s target scan
      if (stance !== 'passive' && pet.aiScanCd <= 0) {
        pet.aiScanCd = 0.2;
        if (stance === 'attack_target') {
          if (isValidPetEnemy(state.lastHitEntity) && Math.hypot(state.lastHitEntity.x - pet.x, state.lastHitEntity.y - pet.y) <= 650) {
            pet.combatTarget = state.lastHitEntity;
          }
        } else if (stance === 'neutral') {
          const candidates = [
            pet.lastAttacker && (state.time - pet.lastAttacker.at < 9) ? pet.lastAttacker.ref : null,
            state.lastPlayerAttacker && (state.time - state.lastPlayerAttacker.at < 9) ? state.lastPlayerAttacker.ref : null,
            state.lastPetAttacker && (state.time - state.lastPetAttacker.at < 9) ? state.lastPetAttacker.ref : null,
            state.lastHitEntity
          ];
          const found = candidates.find(c => isValidPetEnemy(c) && Math.hypot(c.x - pet.x, c.y - pet.y) <= 560);
          if (found) pet.combatTarget = found;
        } else if (stance === 'aggressive') {
          let bestE = null, bestED = Infinity;
          (state.entities || []).forEach(e => {
            if (!isValidPetEnemy(e)) return;
            if (state.diving && e.habitat !== 'water' && !e.underwaterOnly) return;
            if (!state.diving && e.underwaterOnly) return;
            const dPet = Math.hypot(e.x - pet.x, e.y - pet.y);
            const dOwner = moveMode === 'follow' ? Math.hypot(e.x - p.x, e.y - p.y) : Infinity;
            if ((dPet <= 480 || dOwner <= 480) && dPet < bestED) { bestED = dPet; bestE = e; }
          });
          if (bestE) pet.combatTarget = bestE;
        }
      }

      // Smart Pet Teleport Leash for follow pets stuck > 950px behind for >= 3s
      const distOwner = Math.hypot(p.x - pet.x, p.y - pet.y);
      if (moveMode === 'follow' && distOwner > 950) {
        pet.stuckFarSec = (pet.stuckFarSec || 0) + dt;
        if (pet.stuckFarSec >= 3.0) {
          const ba = (p.aimAngle || 0) + Math.PI;
          const dest = resolveFreePosition(zone, p.x + Math.cos(ba) * 95, p.y + Math.sin(ba) * 95, { flying: pet.habitat === 'air', canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)) });
          pet.x = dest.x; pet.y = dest.y;
          pet.stuckFarSec = 0; pet.combatTarget = null;
          state.fx.push({ x: pet.x, y: pet.y, r: 24, color: '#7ef2ff', life: 0.3, maxLife: 0.3 });
        }
      } else {
        pet.stuckFarSec = 0;
      }

      pet.mateBoost = window.KNG.Taming.hasMateBoost(pet, petsHere);
      if (pet.combatTarget) pet.lastCombatAt = state.time;
      tickPetSurvival(pet, sp, dt);
      // Dropped items pickup straight into pet's inventory (eggs stay on ground for owner!)
      if (state.droppedItems && state.droppedItems.length) {
        for (let di = state.droppedItems.length - 1; di >= 0; di--) {
          const dr = state.droppedItems[di];
          if (Math.hypot(dr.x - pet.x, dr.y - pet.y) <= 44) {
            const lr = routeLoot(dr.itemId, dr.qty || 1, pet, pet.x, pet.y);
            dr.qty = (dr.qty || 1) - lr.added;
            if (dr.qty <= 0) state.droppedItems.splice(di, 1);
          }
        }
      }

      // Active Combat Chase & Attack (Head-Origin Hitbox + Whisker Steering + Boids Separation)
      pet.specialCd = Math.max(0, (pet.specialCd || 0) - dt);
      if (pet.combatTarget && isValidPetEnemy(pet.combatTarget)) {
        pet.stayIdleSec = 0; pet.resting = false;
        const tgt = pet.combatTarget;
        const prof = window.KNG.getAttackProfile ? window.KNG.getAttackProfile(sp) : { bodyRadius: 20, meleeReach: 48, cd: 0.9, style: 'bite', projColor: '#ffe07d' };
        const spSkill = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(sp, pet.element);
        const dx = tgt.x - pet.x, dy = tgt.y - pet.y, dTgt = Math.hypot(dx, dy);
        const effD = getEdgeDist(pet, tgt, getBodyRadius(pet, sp), getBodyRadius(tgt, tgt.spec));
        const ang = Math.atan2(dy, dx);
        pet.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
        // Fire special skill from mid-range if ready & target is NOT KO'd!
        const spInRange = spSkill && isSpecialInRange(spSkill, dTgt);
        const crossReady = (pet._crossSkillLockUntil || 0) <= (state.time || 0);
        if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.tryCastAiSkill(state, pet, sp, tgt, getSkillV222Api())) {
          // Đã tung chiêu đặc biệt v2.2.2
        } else if (spSkill && pet.specialCd <= 0 && crossReady && spInRange) {
          pet.specialCd = spSkill.aiCd || 6.5;
          fireCreatureSpecial(pet, sp, pet.element, ang, {
            fromPlayerPet: true, attackerId: pet.uid, petRef: pet, dmgScale: (state.tameAuraTimer > 0 ? 1.8 : 1) * (pet.mateBoost ? 1.15 : 1)
          });
        }
        const pOpts = { flying: pet.habitat === 'air', canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)), radius: 14 };
        if (_p2 && _p2.CreatureCombatAIFixer) _p2.CreatureCombatAIFixer.sanitizeCreatureCombatState(pet);
        const pEdgeOk = _p2 && _p2.CreatureCombatAIFixer
          ? _p2.CreatureCombatAIFixer.isWithinEdgeReach(pet, tgt, getBodyRadius(pet, sp), getBodyRadius(tgt, tgt.spec), prof.meleeReach || 48)
          : effD <= (prof.meleeReach || 48) * 0.88;
        if (!pEdgeOk && effD > (prof.meleeReach || 48) * 0.88) {
          const chaseSpd = pet.isBaby ? Math.max(38, pet.spd * 1.04) : Math.max(85, pet.spd * 1.05);
          const sep = computeSeparation(pet, petsHere, 56);
          const aimAng = steerAroundObstacles(zone, pet.x, pet.y, Math.atan2(dy + sep.y * 42, dx + sep.x * 42), chaseSpd * dt, pOpts);
          const mvP = moveWithSlide(zone, pet.x, pet.y, Math.cos(aimAng) * chaseSpd * dt, Math.sin(aimAng) * chaseSpd * dt, pOpts);
          pet.x = mvP.x; pet.y = mvP.y; pet.moving = true;
        } else if (pet.atkCd <= 0 || (pet.atk2Cd || 0) <= 0) {
          // Lực tách nhẹ giữa các thú đồng minh khi vây Boss để không chồng đè lên nhau
          const sepRing = computeSeparation(pet, petsHere, 54);
          if (Math.hypot(sepRing.x, sepRing.y) > 0.05) {
            const mvSep = moveWithSlide(zone, pet.x, pet.y, sepRing.x * 46 * dt, sepRing.y * 46 * dt, pOpts);
            pet.x = mvSep.x; pet.y = mvSep.y;
          }
          if (pet.reactionDelay > 0) { pet.reactionDelay = Math.max(0, pet.reactionDelay - dt); return; }
          const secP = window.KNG.getCreatureSecondaryProfile ? window.KNG.getCreatureSecondaryProfile(sp) : null;
          let nearbyFoes = 0;
          state.entities.forEach(en => { if (!en.dead && Math.hypot(en.x - pet.x, en.y - pet.y) <= 95) nearbyFoes++; });
          let daPet = ang - (pet.facingAngle !== undefined ? pet.facingAngle : ang);
          while (daPet > Math.PI) daPet -= Math.PI * 2; while (daPet < -Math.PI) daPet += Math.PI * 2;
          const useStomp = !!(secP && secP.type === 'ground_stomp' && nearbyFoes >= 2 && (pet.atk2Cd || 0) <= 0);
          const useTail = !!(secP && secP.type === 'tail_swipe' && Math.abs(daPet) > 1.35 && (pet.atk2Cd || 0) <= 0);
          if (useStomp || useTail) {
            pet.atk2Cd = secP.cd || 2.3;
            const dmg2 = Math.round(pet.atk * (state.tameAuraTimer > 0 ? 2 : 1) * (pet.mateBoost ? 1.15 : 1) * (secP.dmgMult || 1.4));
            if (window.KNG.PixelFxVFX) {
              window.KNG.PixelFxVFX.spawn(useStomp ? 'ground-slam' : secP.vfxId, pet.x, pet.y, {
                angle: useTail ? ang : 0, scale: 1.15, playbackRate: useStomp ? 0.85 : 0.95,
                palette: secP.palette || 'earth', maxConcurrent: 1
              });
            }
            const r2 = useStomp ? (secP.radius || 88) : (secP.reach || 74);
            state.entities.forEach(en => {
              if (en.dead || getEdgeDist(pet, en, getBodyRadius(pet, sp), getBodyRadius(en, en.spec)) > r2) return;
              damageEntity(en, dmg2, { attackerId: pet.uid, elem: pet.element, bleed: useTail, color: prof.projColor || '#7cffb2' });
              if (!en.isBoss && secP.slowDur) en.slowTimer = Math.max(en.slowTimer || 0, secP.slowDur);
            });
          } else if (pet.atkCd <= 0) {
            pet.atkCd = ((prof.cd || 0.9) * ((pet.frenzyTimer || 0) > 0 ? 0.80 : 1)) / (window.KNG.ArkCreatureSkillsV222 ? window.KNG.ArkCreatureSkillsV222.getActorAtkSpeedMult(pet) : 1);
            pet.facingAngle = ang;
            const pMove = window.KNG.getMeleeComboMove ? window.KNG.getMeleeComboMove(sp, 0, false) : null;
            const basePetDmg = pet.atk * (state.tameAuraTimer > 0 ? 2 : 1) * (pet.mateBoost ? 1.15 : 1) * (pMove ? pMove.dmgMult || 1 : 1);
            const pStrike = getMeleeStrikeOrigin(pet, sp, ang, pMove);
            spawnAnatomicalFX(pet, sp, ang, tgt.x, tgt.y - 10, pMove);
            const pHitDist = Math.hypot(tgt.x - pStrike.x, tgt.y - pStrike.y);
            if (pHitDist <= (prof.meleeReach || 48) * 0.95 + getBodyRadius(tgt, tgt.spec)) {
              const dmg = Math.round(basePetDmg * (window.KNG.ArkCreatureSkillsV222 ? window.KNG.ArkCreatureSkillsV222.getActorAtkMult(pet, true, tgt, state, getSkillV222Api()) : 1));
              damageEntity(tgt, dmg, { attackerId: pet.uid, elem: pet.element, bleed: !!(pMove && Math.random() < (pMove.bleedChance || 0)), color: prof.projColor || '#7cffb2' });
              if (pMove && pMove.status && !tgt.dead) applyStatus(tgt, pMove.status, 1, pet.uid);
              applyCreatureMeleeCleave(pet, sp, tgt, ang, dmg, { fromPlayerSide: true, attackerId: pet.uid, elem: pet.element, color: prof.projColor || '#7cffb2' });
            }
          }
        }
        return;
      }

      // v2.3.7: Thú nuôi AI ăn thịt/tạp tự lại cạp xác (<=260px) khi hết địch gần (<=220px) & túi <85% tải trọng
      if (stance !== 'passive' && !(state.rallyPoint && state.rallyPoint.zoneId === state.zoneId && state.rallyPoint.until > state.time) &&
          window.KNG.canSpeciesEatCorpse && window.KNG.canSpeciesEatCorpse(sp) &&
          Array.isArray(state.corpses) && state.corpses.length > 0) {
        const hasNearFoe = (state.entities || []).some(en => en && !en.dead && !en.sleeping && !en.hackable && !en.isDummy && Math.hypot(en.x - pet.x, en.y - pet.y) <= 220);
        const curPW = (window.KNG.Taming && window.KNG.Taming.getInvWeight) ? window.KNG.Taming.getInvWeight(pet.inv, pet.creatureId) : 0;
        const maxPW = getEffectivePetMaxWeight(pet);
        if (!hasNearFoe && curPW < maxPW * 0.85) {
          let nearC = null, nearCD = 260;
          for (let ci = 0; ci < state.corpses.length; ci++) {
            const c = state.corpses[ci];
            if (!c || c.zoneId !== state.zoneId || c.corpseHp <= 0) continue;
            const dc = Math.hypot(c.x - pet.x, c.y - pet.y);
            if (dc <= nearCD) { nearCD = dc; nearC = c; }
          }
          if (nearC) {
            pet.stayIdleSec = 0; pet.resting = false;
            if (nearCD > 44) {
              const ca = Math.atan2(nearC.y - pet.y, nearC.x - pet.x);
              const mvC = moveWithSlide(zone, pet.x, pet.y, Math.cos(ca) * pet.spd * dt, Math.sin(ca) * pet.spd * dt, {
                flying: pet.habitat === 'air', pureAquatic: isPureAquaticSpecies(sp), radius: 12
              });
              pet.x = mvC.x; pet.y = mvC.y; pet.moving = true;
              pet.dir = Math.abs(Math.cos(ca)) >= Math.abs(Math.sin(ca)) ? (Math.cos(ca) >= 0 ? 'right' : 'left') : (Math.sin(ca) >= 0 ? 'down' : 'up');
            } else if (pet.atkCd <= 0) {
              pet.atkCd = 1.05;
              harvestCorpse(nearC, Math.max(20, Math.round(pet.atk * 0.9)), { pet, spec: sp, silent: true });
            }
            return;
          }
        }
      }

      // Non-combat movement modes: Smart Follow (110-160px behind owner, speed match, smooth decel) / Stay / Wander
      if (moveMode === 'follow') {
        pet.stayIdleSec = 0; pet.resting = false;
        const slotDist = fDistObj.id === 'near' ? 110 : fDistObj.id === 'far' ? 160 : 135;
        const backAng = (p.aimAngle || 0) + Math.PI;
        const slotX = p.x + Math.cos(backAng) * slotDist;
        const slotY = p.y + Math.sin(backAng) * slotDist;
        const dx = slotX - pet.x, dy = slotY - pet.y, d = Math.hypot(dx, dy);
        if (d > 22) {
          const sep = computeSeparation(pet, petsHere, 56);
          const decel = d < 60 ? Math.max(0.28, d / 60) : 1.0;
          const fastFollow = state.sprinting || Math.hypot(p.x - pet.x, p.y - pet.y) > 220;
          const matchSpd = pet.isBaby
            ? (fastFollow ? pet.spd * 1.06 : pet.spd)
            : (fastFollow ? Math.min(185, pet.spd * 1.12) : pet.spd);
          const petPureAq = isPureAquaticSpecies(sp);
          const fOpts = { flying: pet.habitat === 'air', pureAquatic: petPureAq, canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)), radius: 12 };
          const aimAng = steerAroundObstacles(zone, pet.x, pet.y, Math.atan2(dy + sep.y * 48, dx + sep.x * 48), matchSpd * decel * dt, fOpts);
          const mvP = moveWithSlide(zone, pet.x, pet.y, Math.cos(aimAng) * matchSpd * decel * dt, Math.sin(aimAng) * matchSpd * decel * dt, fOpts);
          pet.x = mvP.x; pet.y = mvP.y; pet.moving = true;
          if (petPureAq && !state.diving && state.terrain && state.terrain.getWaterDepth && state.terrain.getWaterDepth(pet.x, pet.y) < 1 && state.terrain.findNearestDeepWater) {
            const dw = state.terrain.findNearestDeepWater(pet.x, pet.y, 800);
            if (dw) { pet.x = dw.x; pet.y = dw.y; }
          }
          pet.dir = Math.abs(Math.cos(aimAng)) >= Math.abs(Math.sin(aimAng)) ? (Math.cos(aimAng) >= 0 ? 'right' : 'left') : (Math.sin(aimAng) >= 0 ? 'down' : 'up');
        }
      } else if (moveMode === 'stay') {
        const ax = pet.anchorX !== undefined ? pet.anchorX : pet.x;
        const ay = pet.anchorY !== undefined ? pet.anchorY : pet.y;
        const dx = ax - pet.x, dy = ay - pet.y, d = Math.hypot(dx, dy);
        if (d > 14) {
          const mvP = moveWithSlide(zone, pet.x, pet.y, (dx / d) * pet.spd * 0.85 * dt, (dy / d) * pet.spd * 0.85 * dt, {
            flying: pet.habitat === 'air',
            pureAquatic: isPureAquaticSpecies(sp),
            canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)),
            radius: 12
          });
          pet.x = mvP.x; pet.y = mvP.y; pet.moving = true;
          pet.stayIdleSec = 0; pet.resting = false;
        } else {
          pet.stayIdleSec = (pet.stayIdleSec || 0) + dt;
          if (pet.stayIdleSec >= 5) pet.resting = true;
        }
      } else if (moveMode === 'wander') {
        pet.stayIdleSec = 0; pet.resting = false;
        const ax = pet.anchorX !== undefined ? pet.anchorX : pet.x;
        const ay = pet.anchorY !== undefined ? pet.anchorY : pet.y;
        pet.wT = (pet.wT || 0) - dt;
        if (pet.wT <= 0) {
          pet.wT = 1.6 + Math.random() * 2;
          const ang = Math.random() * Math.PI * 2, r = Math.random() * 260;
          pet.tx = ax + Math.cos(ang) * r; pet.ty = ay + Math.sin(ang) * r;
        }
        if (pet.tx !== undefined) {
          const dx = pet.tx - pet.x, dy = pet.ty - pet.y, d = Math.hypot(dx, dy);
          if (d > 12) {
            const mvP = moveWithSlide(zone, pet.x, pet.y, (dx / d) * pet.spd * 0.45 * dt, (dy / d) * pet.spd * 0.45 * dt, {
              flying: pet.habitat === 'air',
              pureAquatic: isPureAquaticSpecies(sp),
              canClimb: !!(window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(sp)),
              radius: 12
            });
            pet.x = mvP.x; pet.y = mvP.y; pet.moving = true;
            pet.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
          }
        }
        // Wander auto-harvest for Trike/Ankylo/Beaver!
        if (sp && sp.gatherBonus) {
          pet.gatherCd = (pet.gatherCd || 5) - dt;
          if (pet.gatherCd <= 0) {
            pet.gatherCd = 6;
            const res = sp.gatherBonus === 'stone_alloy' ? 'stone' : 'wood';
            addItem(res, 2); floater(pet.x, pet.y - 32, `+2 ${window.KNG.ITEMS[res].name}`, '#b5f59d');
          }
        }
        // Periodic Unfertilized Egg Laying (females of egg-laying species; cap 12/zone, despawn 360s)
        if (sp && pet.gender === 'female' && window.KNG.Taming.isEggLayer && window.KNG.Taming.isEggLayer(sp)) {
          const timersE = window.KNG.Taming.getBreedingTimers(sp);
          if (pet.unfertCd === undefined) pet.unfertCd = timersE.unfertInterval;
          const mateBoostSpeed = window.KNG.Taming.hasMateBoost(pet, petsHere) ? 1.6 : 1.0;
          pet.unfertCd -= dt * mateBoostSpeed;
          if (pet.unfertCd <= 0) {
            pet.unfertCd = timersE.unfertInterval;
            const zoneEggs = (state.eggs || []).filter(eg => eg.zoneId === state.zoneId).length;
            if (zoneEggs < 12) {
              const itemId = window.KNG.Taming.getEggItemId(sp);
              state.eggs.push({
                zoneId: state.zoneId, creatureId: sp.id, fertilized: false, itemId,
                x: pet.x + (Math.random() - 0.5) * 28, y: pet.y + 18,
                color: sp.accent || '#e6dfd0', expiresAt: Date.now() + Math.round(360000 * Math.max(0.5, getWorldRates().spoilTime))
              });
              floater(pet.x, pet.y - 28, '🥚 Đẻ trứng!', '#ffe9b8');
            }
          }
        }
        // Camp Breeding: Mobile timers (matingSec, cooldownSec, incubateSec, matureSec)
        if (state.zoneId === 'camp') {
          const nowMs = Date.now();
          if ((pet.mateCdUntil || 0) <= nowMs) {
            pet.breedCd = (pet.breedCd || 18) - dt * Math.max(0.5, getWorldRates().matingSpeed);
            if (pet.breedCd <= 0) {
              const mate = petsHere.find(o => o.moveMode === 'wander' && (o.mateCdUntil || 0) <= nowMs && window.KNG.Taming.canBreedPair(pet, o));
              if (mate) {
                const bSp = window.KNG.CREATURE_MAP[pet.creatureId];
                const bt = window.KNG.Taming.getBreedingTimers ? window.KNG.Taming.getBreedingTimers(bSp) : { matingSec: 20, cooldownSec: 180, incubateSec: 60, matureSec: 90 };
                pet.breedCd = bt.matingSec; mate.breedCd = bt.matingSec;
                const fem = pet.gender === 'female' ? pet : mate;
                fem.mateCdUntil = nowMs + bt.cooldownSec * 1000;
                spawnParticles((pet.x + mate.x) / 2, Math.min(pet.y, mate.y) - 22, 'heart', 5, '#ff69b4');
                if (bSp && !window.KNG.Taming.isEggLayer(bSp)) {
                  const babyLv = Math.round(((pet.lv || 1) + (mate.lv || 1)) / 2);
                  const bornRes = window.KNG.ArkStatMutationV222 ? window.KNG.ArkStatMutationV222.buildBredEggInheritance(pet, mate, bSp) : {};
                  const bornPet = addTamedPet(bSp, babyLv, pet.element || mate.element || null, 'Sinh Con Non', 1.0, true, { inheritedStats: bornRes.inheritedStats, inheritedMutations: bornRes.inheritedMutations });
                  if (bornPet && window.KNG.ArkStatMutationV222) {
                    window.KNG.ArkStatMutationV222.rollAndApplyHatchMutations(bornPet, { inheritedMutations: bornRes.inheritedMutations }, state, { toast, logChat });
                  }
                  toast(`🍼 ${fem.name} vừa sinh con non ${bSp.name} [Lv.${babyLv}]! (Nghỉ phối ${Math.round(bt.cooldownSec / 60)}p)`, 'good');
                  saveGame(true);
                } else {
                  const incLv = (state.campLevels && state.campLevels.incubator) || 1;
                  const bioLv = (state.campLevels && state.campLevels.bio_hatchery) || 1;
                  const hatchMs = Math.max(8000, Math.round((bt.incubateSec * 1000) / Math.min(2.5, 1 + (incLv - 1) * 0.1 + (bioLv - 1) * 0.15)));
                  const egg = window.KNG.Taming.createBredEgg(pet, mate, hatchMs);
                  egg.fertilized = true; egg.zoneId = state.zoneId; egg.x = fem.x + 22; egg.y = fem.y + 18;
                  state.eggs.push(egg);
                  toast(`🥚 ${fem.name} đẻ Trứng Đã Thụ Tinh [Lv.${egg.eggLevel}]${egg.mutated ? ' ✨ ĐỘT BIẾN!' : ''} (Nghỉ phối ${Math.round(bt.cooldownSec / 60)}p)!`, 'good');
                }
              }
            }
          }
        }
      }
    });
    if (state.playerHurtTimer > 0) state.playerHurtTimer = Math.max(0, state.playerHurtTimer - dt);

    // Throttled strict proximity interact candidate update (0.15s)
    state.interactScanCd = (state.interactScanCd || 0) - dt;
    if (state.interactScanCd <= 0) { state.interactScanCd = 0.15; updateInteractCandidate(); }

    // Smooth Spyglass zoom-out camera lerp
    const targetZoom = (state.spyglass && state.spyglass.active) ? 0.83 : 1.0;
    state.camZoom = (state.camZoom || 1.0) + (targetZoom - (state.camZoom || 1.0)) * Math.min(1, dt * 8);

    // Ecosystem, Mate Boost, Hit-Reaction Temperament & Size Intimidation AI
    state.entities.forEach(e => {
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.lungeT > 0) e.lungeT = Math.max(0, e.lungeT - dt * 4.5);
      if (e.dead || e === state.grabbedEntity) return;
      if (state.diving && e.habitat !== 'water' && !e.underwaterOnly) return;
      if (!state.diving && e.underwaterOnly) return;
      if (e.roarT > 0) e.roarT = Math.max(0, e.roarT - dt);
      if (e.eatT > 0) e.eatT = Math.max(0, e.eatT - dt);
      if (e.intimidated > 0) e.intimidated = Math.max(0, e.intimidated - dt);
      if (e.frenzyTimer > 0) e.frenzyTimer = Math.max(0, e.frenzyTimer - dt);
      tickStatuses(e, dt, false);
      if (e.dead) return;
      if (e.poisonTimer > 0) { e.poisonTimer -= dt; }
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.provoked > 0) e.provoked = Math.max(0, e.provoked - dt);
      if (e.fleeTimer > 0) e.fleeTimer = Math.max(0, e.fleeTimer - dt);
      if (e.trapped > 0) { e.trapped -= dt; return; }
      if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); return; }
      if (e.passiveFeedCd > 0) e.passiveFeedCd = Math.max(0, e.passiveFeedCd - dt);
      if (e.submitting) {
        clearSleepCombatState(e);
        e.submitTimer = Math.max(0, (Number(e.submitTimer) || 0) - dt);
        if (e.submitTimer <= 0) {
          e.submitting = false;
          e._submitCooldownUntil = state.time + 15;
          e.hp = Math.min(e.maxHp, Math.round(e.hp + e.maxHp * 0.15));
          e.provoked = 16;
          floater(e.x, e.y - 44, '⚔️ Hết phục tùng! (+15% HP)', '#ff9a36');
        }
        return;
      }
      if (!e.sleeping && !e.hackable && !e.isDummy && e.hp < e.maxHp && (state.time - (e.lastDamagedAt || -99)) >= 3.5) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.006 * dt);
      }
      if (!e.sleeping && !e.hackable && !e.mecha && !e.isBoss && !e.isDummy && (e.torpor || 0) > 0 && (state.time - (e.lastTorporAt || -99)) >= 6.0) {
        const decayRate = (_arkWS && _arkWS.getTorporDrainRate)
          ? _arkWS.getTorporDrainRate(e)
          : Math.max(1.5, (e.maxTorpor || 100) / 180) * getWorldRates().torporDrain;
        e.torpor = Math.max(0, e.torpor - decayRate * dt);
      }
      if (e.snareImmuneTimer > 0) e.snareImmuneTimer = Math.max(0, e.snareImmuneTimer - dt);
      if (e.snaredTimer > 0) {
        e.snaredTimer = Math.max(0, e.snaredTimer - dt);
        e.chargeState = null;
        if (e.snaredTimer <= 0) {
          e.snareKind = null;
          e.snareImmuneTimer = 10;
          floater(e.x, e.y - 40, '✂️ Đã thoát trói (kháng 10s)', '#ffe28a');
        }
        if (!e.sleeping && !e.hackable) return;
      }
      if (e.sleeping || e.isSleeping) {
        clearSleepCombatState(e);
        if (window.KNG.Taming && window.KNG.Taming.tickSleepingTameInv) {
          window.KNG.Taming.tickSleepingTameInv(e, dt, state, { toast, floater, closeModal, addTamedPet });
        }
        if (_arkWS && _arkWS.tickSleepingTorpor) {
          const tw = _arkWS.tickSleepingTorpor(e, dt);
          if (tw.woke) floater(e.x, e.y - 36, '☀ Đã tỉnh dậy!', '#ffe875');
        }
        return;
      }
      if (e.hackable) { clearSleepCombatState(e); return; }
      // Wild Creature Physics Charge tick
      if (e.chargeState) {
        const cs = e.chargeState; cs.timer -= dt; cs.elapsed = (cs.elapsed || 0) + dt;
        const cOpts = { flying: e.habitat === 'air' || !!cs.barrelRoll, pureAquatic: isPureAquaticSpecies(e.spec || e), canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(e.spec), radius: 16 };
        const cmv = moveWithSlide(zone, e.x, e.y, Math.cos(cs.ang) * cs.speed * dt, Math.sin(cs.ang) * cs.speed * dt, cOpts);
        const blocked = !cs.barrelRoll && Math.hypot(cmv.x - e.x, cmv.y - e.y) < cs.speed * dt * 0.25;
        e.x = cmv.x; e.y = cmv.y; e.moving = true;
        if (cs.pounce) { const prz = Math.min(1, cs.elapsed / (cs.dur || 0.31)); e.dropZ = 4 * (cs.peakZ || 28) * prz * (1 - prz); }
        if (cs.barrelRoll) {
          cs.fxCd = (cs.fxCd || 0) - dt;
          if (cs.fxCd <= 0) { cs.fxCd = 0.06; state.fx.push({ kind: 'barrel_roll', x: e.x, y: e.y - 18, r: 30, ang: cs.ang, color: cs.color || '#d8f6ff', life: 0.3, maxLife: 0.3 }); }
        } else {
          tryDestroyEnvProps(e, e.spec, { active: true, isCharge: true, radius: 64 }); // 0% item drops
        }
        if (!cs.hitIds.includes('player') && Math.hypot(p.x - e.x, p.y - e.y) < 36 && !isPlayerImmune()) {
          cs.hitIds.push('player');
          wearEquippedArmor(cs.dmg);
          const finalD = computeArkMitigatedPlayerDmg(cs.dmg);
          p.hp -= finalD; p.hitFlash = 0.14; p.lastDamagedAt = state.time; state.camShake = Math.max(state.camShake || 0, 0.22);
          p.x += Math.cos(cs.ang) * 44; p.y += Math.sin(cs.ang) * 32;
          floater(p.x, p.y - 38, `💥 -${finalD} CHOÁNG!`, cs.color);
          if (cs.status) applyStatus(p, cs.status, 1, e.id);
          if (p.hp <= 0) triggerDeathRespawn();
        }
        (state.pets || []).forEach(pt => {
          if (pt.zoneId === state.zoneId && pt.hp > 0 && !cs.hitIds.includes(pt.uid) && Math.hypot(pt.x - e.x, pt.y - e.y) < 38) {
            cs.hitIds.push(pt.uid);
            const chDmg = Math.round(cs.dmg * 0.78);
            pt.hp -= chDmg; pt.hitFlash = 0.14; pt.lastDamagedAt = state.time;
            if (!pt._knockbackImmune) { pt.x += Math.cos(cs.ang) * 38; pt.y += Math.sin(cs.ang) * 28; }
          }
        });
        if (blocked || cs.timer <= 0) {
          if (blocked) spawnParticles(e.x, e.y, 'dot', 9, '#d8c5a0');
          if (cs.pounce) e.dropZ = 0;
          e.chargeState = null;
        }
        return;
      }
      // Wild Creature Ledge Drop Gravity tick
      if (e.ledgeDrop) {
        e.ledgeDrop.t += dt;
        const pr = Math.min(1, e.ledgeDrop.t / e.ledgeDrop.dur);
        e.dropZ = 4 * e.ledgeDrop.peakZ * pr * (1 - pr);
        if (pr >= 1) {
          e.dropZ = 0; e.ledgeDrop = null;
          spawnParticles(e.x, e.y + 8, 'dot', 5, '#d6c19e');
        }
      } else { e.dropZ = 0; }
      // Lazy off-screen AI throttle: distant creatures (>1200px) step every 0.5s for 120FPS mobile!
      if (!e.isBoss && Math.hypot(e.x - p.x, e.y - p.y) > 1200) {
        e.farAiCd = (e.farAiCd || 0) - dt;
        if (e.farAiCd > 0) return;
        e.farAiCd = 0.5;
      }
      e.mateBoost = window.KNG.Taming.hasMateBoost(e, state.entities);
      const emx = e.x - (e.prevX || e.x), emy = e.y - (e.prevY || e.y);
      e.moving = Math.hypot(emx, emy) > 0.3;
      if (e.moving) e.dir = Math.abs(emx) >= Math.abs(emy) ? (emx >= 0 ? 'right' : 'left') : (emy >= 0 ? 'down' : 'up');
      e.prevX = e.x; e.prevY = e.y;

      (state.builds[state.zoneId] || []).forEach(b => {
        if (b.type === 'dino_gate' && Math.hypot(b.x - e.x, b.y - e.y) < 56) {
          e.trapped = 12; floater(e.x, e.y - 30, '⛩ BỊ NHỐT CỔNG BẪY (12s)!', '#ffd24d');
        } else if (b.type === 'spike_wall') {
          const dxS = e.x - b.x, dyS = e.y - b.y;
          const distS = Math.hypot(dxS, dyS);
          if (distS < 46) {
            const nxS = distS > 0.1 ? dxS / distS : 1;
            const nyS = distS > 0.1 ? dyS / distS : 0;
            e.x = b.x + nxS * 48;
            e.y = b.y + nyS * 48;
            if (!e.dead && !e.sleeping && !e.hackable && (e._spikeCd || 0) <= 0) {
              const sDmg = Math.max(4, Math.round((e.maxHp || 100) * 0.015));
              e.hp = Math.max(1, (e.hp || 1) - sDmg);
              e.hitFlash = 0.12;
              e._spikeCd = 0.9;
              spawnParticles(e.x, e.y, 'dot', 4, '#ffd27a');
              floater(e.x, e.y - 30, `-${sDmg} 🪵 Gai`, '#ffaa66');
            }
          }
        }
      });
      if (e._spikeCd > 0) e._spikeCd -= dt;

      const frostE = e.statusEffects && e.statusEffects.frost ? 0.65 : 1.0;
      const sp = e.spd * (e.slowTimer > 0 ? 0.60 : 1) * frostE;
      const szTier = e.spec.sizeTier || 2;
      const diet = e.spec.diet || 'carn';
      const temp = e.temperament || 'predator_smart';

      // Universal ARK Torpor Flee AI (>= 75% torpor, recovers below 60%) for all biological wild creatures
      syncWildTorporFlee(e, null);
      if (e.torporFleeing && !e.sleeping && !e.hackable) {
        e.aiTarget = null;
        e.provoked = 0;
        if (!(e.snaredTimer > 0) && !(e.bolad > 0) && !(e.netted > 0)) {
          let srcX = p.x, srcY = p.y;
          let minSrcD = (state.respawnTimer > 0) ? Infinity : Math.hypot(p.x - e.x, p.y - e.y);
          for (let pi = 0; pi < petsHere.length; pi++) {
            const pt = petsHere[pi];
            if (!pt || pt.hp <= 0) continue;
            const dPt = Math.hypot(pt.x - e.x, pt.y - e.y);
            if (dPt < minSrcD) { minSrcD = dPt; srcX = pt.x; srcY = pt.y; }
          }
          if (!Number.isFinite(minSrcD) && e._torporFleeFrom && (state.time - (e._torporFleeFrom.at || -99)) <= 5.0) {
            srcX = e._torporFleeFrom.x; srcY = e._torporFleeFrom.y;
          }
          let awayAng = Math.atan2(e.y - srcY, e.x - srcX);
          if (e.x < 120 || e.x > zone.width - 120 || e.y < 120 || e.y > zone.height - 120) {
            const inAng = Math.atan2(zone.height * 0.5 - e.y, zone.width * 0.5 - e.x);
            const diff = Math.atan2(Math.sin(inAng - awayAng), Math.cos(inAng - awayAng));
            awayAng += diff * 0.55;
          }
          const eOpts = { flying: e.habitat === 'air', pureAquatic: isPureAquaticSpecies(e.spec || e), canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(e.spec), radius: 14 };
          const fleeAng = steerAroundObstacles(zone, e.x, e.y, awayAng, sp * 0.85 * dt, eOpts);
          const mvF = moveWithSlide(zone, e.x, e.y, Math.cos(fleeAng) * sp * 0.85 * dt, Math.sin(fleeAng) * sp * 0.85 * dt, eOpts);
          e.x = mvF.x; e.y = mvF.y;
          e.faceX = Math.cos(fleeAng) >= 0 ? 1 : -1;
          e.moving = true;
          e.climbing = !!mvF.climbing;
          if (eOpts.pureAquatic && !state.diving && state.terrain && state.terrain.getWaterDepth && state.terrain.getWaterDepth(e.x, e.y) < 1 && state.terrain.findNearestDeepWater) {
            const dw = state.terrain.findNearestDeepWater(e.x, e.y, 800);
            if (dw) { e.x = dw.x; e.y = dw.y; }
          }
        }
        return;
      }

      // Flee behavior: Babies, passive_flee when hit, or predator_smart at HP<15%
      if (e.fleeTimer > 0) {
        const a = Math.atan2(e.y - p.y, e.x - p.x);
        const fOpts = { flying: e.habitat === 'air', pureAquatic: isPureAquaticSpecies(e.spec || e), canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(e.spec), radius: 14 };
        const fleeAng = steerAroundObstacles(zone, e.x, e.y, a, sp * 1.08 * dt, fOpts);
        const mvF = moveWithSlide(zone, e.x, e.y, Math.cos(fleeAng) * sp * 1.08 * dt, Math.sin(fleeAng) * sp * 1.08 * dt, fOpts);
        e.x = mvF.x; e.y = mvF.y;
        e.faceX = Math.cos(fleeAng) >= 0 ? 1 : -1;
        e.moving = true;
        return;
      }

      // Baby creatures NEVER attack anyone — they flee when scared!
      if (e.isBaby || (diet === 'passive' && !(e.provoked > 0))) {
        const dp = Math.hypot(p.x - e.x, p.y - e.y);
        if (dp < 150) {
          const a = Math.atan2(e.y - p.y, e.x - p.x);
          e.x = Math.max(60, Math.min(zone.width - 60, e.x + Math.cos(a) * sp * 0.78 * dt));
          e.y = Math.max(60, Math.min(zone.height - 60, e.y + Math.sin(a) * sp * 0.78 * dt));
        }
        return;
      }

      // Check Size Intimidation for solo small carnivores (sizeTier 1)
      const countPack = () => state.entities.filter(o => !o.dead && o.creatureId === e.creatureId && Math.hypot(o.x - e.x, o.y - e.y) < 240).length;
      const canChallengeTier = (targetTier, targetHpRatio) => {
        if (szTier >= 2 || targetTier < 2) return true;
        return countPack() >= 3 || targetHpRatio < 0.35;
      };

      const isTargetAlive = (t) => {
        if (!t || !t.ref) return false;
        if (window.KNG.ArkCreatureSkillsV222 && window.KNG.ArkCreatureSkillsV222.isStealthed(t.ref, state)) return false;
        if (t.kind === 'player') return !(state.respawnTimer > 0 || state.flying || state.smokeTimer > 0 || p.respawnShield > 0);
        if (t.kind === 'pet') return t.ref.zoneId === state.zoneId && t.ref.hp > 0 && !(state.mounted && state.activePet === t.ref);
        if (t.kind === 'wild') return !t.ref.dead && !t.ref.sleeping && !t.ref.hackable;
        return false;
      };

      const sitStealth = state.sitting ? 0.55 : 1.0;
      const baseAggroR = e.isBoss ? 520 : (e.provoked > 0 ? 440 : 280);
      const playerMountTier = state.mounted && state.activePet ? (window.KNG.CREATURE_MAP[state.activePet.creatureId].sizeTier || 2) : 1;
      const playerAllowed = (e.provoked > 0) || canChallengeTier(playerMountTier, p.hp / p.maxHp);

      // Throttled 0.2s Smart Aggro Target Selection (Priority 1: threatMap retaliation -> Priority 2: Closest valid target)
      e.aiScanCd = (e.aiScanCd || 0) - dt;
      if (e.aiScanCd <= 0 || (e.aiTarget && !isTargetAlive(e.aiTarget))) {
        e.aiScanCd = 0.2;
        let chosen = null;
        // Prune expired threatMap entries
        if (e.threatMap) {
          Object.keys(e.threatMap).forEach(k => {
            const th = e.threatMap[k];
            if (!th || th.expiresAt <= state.time || !isTargetAlive(th)) delete e.threatMap[k];
          });
        }
        const maxChaseR = baseAggroR * 1.5;

        // Priority 1: Retaliate against attacker in threatMap (Player, Tamed Pet, or Wild creature)
        if (!zone.safeZone && e.threatMap) {
          let bestTh = null, bestThScore = -1;
          Object.values(e.threatMap).forEach(th => {
            const dTh = Math.hypot(th.ref.x - e.x, th.ref.y - e.y);
            if (dTh > maxChaseR) return;
            const score = (th.lastAt || 0) * 10 - dTh * 0.05;
            if (score > bestThScore) { bestThScore = score; bestTh = th; }
          });
          if (bestTh) chosen = { ref: bestTh.ref, kind: bestTh.kind };
        }

        // Priority 2: Closest valid target (Player vs Tamed Pets vs Food-chain prey)
        if (!chosen && !zone.safeZone) {
          let bestD = Infinity;
          // Candidate: Player
          if (diet !== 'herb' && playerAllowed && isTargetAlive({ ref: p, kind: 'player' })) {
            const dp = Math.hypot(p.x - e.x, p.y - e.y);
            const pAggroR = (e.isBoss ? 540 : 240) * sitStealth;
            if (dp < pAggroR && dp < bestD) { bestD = dp; chosen = { ref: p, kind: 'player' }; }
          }
          // Candidates: Same-zone alive unmounted Tamed Pets
          if (diet !== 'herb' || e.provoked > 0) {
            petsHere.forEach(pet => {
              if (!isTargetAlive({ ref: pet, kind: 'pet' })) return;
              const dPet = Math.hypot(pet.x - e.x, pet.y - e.y);
              if (dPet < baseAggroR && dPet < bestD) { bestD = dPet; chosen = { ref: pet, kind: 'pet' }; }
            });
          }
          // Candidates: Food-chain wild prey
          if ((diet === 'carn' || diet === 'mecha') && !e.isBoss && !(e.provoked > 0)) {
            state.entities.forEach(o => {
              if (o === e || o.dead || o.sleeping || o.hackable) return;
              const isPrey = diet === 'mecha' ? !o.mecha : (o.spec.diet === 'herb' || o.spec.diet === 'passive');
              if (!isPrey || !canChallengeTier(o.spec.sizeTier || 1, o.hp / o.maxHp)) return;
              const dPrey = Math.hypot(o.x - e.x, o.y - e.y);
              if (dPrey < 240 && dPrey < bestD) { bestD = dPrey; chosen = { ref: o, kind: 'wild' }; }
            });
          }
        }
        e.aiTarget = chosen;
      }

      const tgtObj = e.aiTarget;
      const validTgt = tgtObj && isTargetAlive(tgtObj);
      if (validTgt && Math.hypot(tgtObj.ref.x - e.x, tgtObj.ref.y - e.y) > baseAggroR * 1.65) {
        e.aiTarget = null;
      }

      if (e.aiTarget && isTargetAlive(e.aiTarget)) {
        const tgt = e.aiTarget.ref, tKind = e.aiTarget.kind;
        const d = Math.hypot(tgt.x - e.x, tgt.y - e.y);
        const prof = window.KNG.getAttackProfile ? window.KNG.getAttackProfile(e.spec) : { range: 58, cd: 1.35, style: 'bite', canRoar: false, knockback: 18, projColor: '#ff9436' };
        if (!e.didAggroRoar && (e.isBoss || prof.canRoar)) {
          e.didAggroRoar = true; e.roarT = 0.65;
          if (e.isBoss) state.camShake = Math.max(state.camShake || 0, 0.32);
          state.fx.push({ kind: 'roar', x: e.x, y: e.y, r: e.isBoss ? 250 : 150, color: e.spec.accent || '#ff7e38', life: 0.55, maxLife: 0.55 });
        }
        e.faceX = tgt.x >= e.x ? 1 : -1;
        const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        const myBR = getBodyRadius(e, e.spec), tgtBR = getBodyRadius(tgt, tgt.spec);
        const holdDist = myBR + tgtBR + Math.min(34, (prof.range || 52) * 0.65);
        const ePureAq = isPureAquaticSpecies(e.spec || e);
        if (d > holdDist) {
          const eOpts = { flying: e.habitat === 'air', pureAquatic: ePureAq, canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(e.spec), radius: 14 };
          const sepE = computeSeparation(e, state.entities, 52);
          const steerAng = steerAroundObstacles(zone, e.x, e.y, Math.atan2(tgt.y - e.y + sepE.y * 44, tgt.x - e.x + sepE.x * 44), sp * 0.74 * dt, eOpts);
          const mvE = moveWithSlide(zone, e.x, e.y, Math.cos(steerAng) * sp * 0.74 * dt, Math.sin(steerAng) * sp * 0.74 * dt, eOpts);
          e.x = mvE.x; e.y = mvE.y; e.climbing = !!mvE.climbing;
          tryDestroyEnvProps(e, e.spec, { active: true, radius: e.isBoss ? 82 : 50 });
        }
        if (ePureAq && !state.diving && state.terrain && state.terrain.getWaterDepth && state.terrain.getWaterDepth(e.x, e.y) < 1 && state.terrain.findNearestDeepWater) {
          const dw = state.terrain.findNearestDeepWater(e.x, e.y, 800);
          if (dw) { e.x = dw.x; e.y = dw.y; }
        }
        e.atkCd -= dt;
        const boostAtk = e.atk * (e.mateBoost ? 1.15 : 1) * (e.intimidated > 0 ? 0.80 : 1) * (window.KNG.ArkCreatureSkillsV222 ? window.KNG.ArkCreatureSkillsV222.getEnemyAtkMult(e) : 1);

        // 5th Boss Leviathan Kraken 3 Special Abilities (targets Player safely respecting shield & ARK armor)
        if (e.creatureId === 'boss_leviathan' && tKind === 'player' && !isPlayerImmune()) {
          e.bossSkillCd = (e.bossSkillCd || 4) - dt;
          if (e.bossSkillCd <= 0) {
            e.bossSkillCd = 4.6 * (e.bossSkillCdMult || 1);
            const pick = Math.floor(Math.random() * 3);
            if (pick === 0) {
              state.fx.push({ kind: 'roar', x: e.x, y: e.y, r: 280, color: '#36f5ff', life: 0.7, maxLife: 0.7 });
              const pa = Math.atan2(e.y - p.y, e.x - p.x); p.x += Math.cos(pa) * 95; p.y += Math.sin(pa) * 95;
              wearEquippedArmor(boostAtk * 0.7);
              p.hp -= computeArkMitigatedPlayerDmg(boostAtk * 0.7); p.lastDamagedAt = state.time; floater(p.x, p.y - 42, '🌀 XOÁY NƯỚC!', '#36f5ff');
            } else if (pick === 1) {
              state.fx.push({ kind: 'slash', x: p.x, y: p.y, r: 68, ang: a, color: '#ff3b5c', lineW: 10, life: 0.35, maxLife: 0.35 });
              applyStatus(p, 'bleed', 1); wearEquippedArmor(boostAtk * 0.9); p.hp -= computeArkMitigatedPlayerDmg(boostAtk * 0.9); p.lastDamagedAt = state.time;
              floater(p.x, p.y - 42, '🐙 QUẤT XÚC TU!', '#ff3b5c');
            } else {
              state.fx.push({ x: p.x, y: p.y, r: 95, color: '#1b1026', lineW: 8, life: 0.8, maxLife: 0.8 });
              applyStatus(p, 'poison', 2); applyStatus(p, 'frost', 1);
              floater(p.x, p.y - 42, '🖤 PHUN MỰC ĐEN!', '#c46bff');
            }
          }
        }

        // Smart Range AI Decision (no forced 100px minRange lockout on melee/cone/aoe/pounce/charge skills)
        e.specialCd = Math.max(0, (e.specialCd || 0) - dt);
        const eSpSkill = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(e.spec, e.element);
        if (eSpSkill && e.specialCd <= 0 && (e._crossSkillLockUntil || 0) <= (state.time || 0)) {
          const pat = eSpSkill.pattern;
          const spMax = eSpSkill.range || 320;
          let allowUse = false;
          if (pat === 'aoe_pulse') {
            let crowd = (Math.hypot(p.x - e.x, p.y - e.y) <= 180 ? 1 : 0);
            petsHere.forEach(pt => { if (pt.hp > 0 && Math.hypot(pt.x - e.x, pt.y - e.y) <= 180) crowd++; });
            allowUse = (crowd >= 2 || CLOSE_SKILL_IDS.has(eSpSkill.id)) && isSpecialInRange(eSpSkill, d);
          } else {
            allowUse = isSpecialInRange(eSpSkill, d) && d <= Math.min(430, spMax);
          }
          if (allowUse) {
            e.specialCd = (eSpSkill.aiCd || 6.5) * (e.bossSkillCdMult || 1);
            fireCreatureSpecial(e, e.spec, e.element, a, { isWild: true, attackerId: e.id, petRef: e, targetX: tgt.x, targetY: tgt.y, targetDist: d });
          }
        }

        if (_p2 && _p2.CreatureCombatAIFixer) _p2.CreatureCombatAIFixer.sanitizeCreatureCombatState(e);
        const wStrikeAng = a;
        const eStrike = getMeleeStrikeOrigin(e, e.spec, wStrikeAng, (e.isBoss && prof.bossTelegraph) ? null : (window.KNG.getMeleeComboMove ? window.KNG.getMeleeComboMove(e.spec, e.comboStep || 0, false) : null));
        const eEdgeOk = _p2 && _p2.CreatureCombatAIFixer
          ? _p2.CreatureCombatAIFixer.isWithinEdgeReach(e, tgt, getBodyRadius(e, e.spec), getBodyRadius(tgt, tgt.spec), prof.meleeReach || 48)
          : false;
        const inHitRange = eEdgeOk || Math.hypot(tgt.x - eStrike.x, tgt.y - eStrike.y) <= (prof.meleeReach || 48) * 0.92 + getBodyRadius(tgt, tgt.spec);
        const eSecP = (!e.isBoss && window.KNG.getCreatureSecondaryProfile) ? window.KNG.getCreatureSecondaryProfile(e.spec) : null;
        if (e.atk2Cd > 0) e.atk2Cd = Math.max(0, e.atk2Cd - dt);
        if (inHitRange && (e.atkCd <= 0 || (eSecP && (e.atk2Cd || 0) <= 0))) {
          let eDa = a - (e.facingAngle !== undefined ? e.facingAngle : a);
          while (eDa > Math.PI) eDa -= Math.PI * 2; while (eDa < -Math.PI) eDa += Math.PI * 2;
          let eCrowd = Math.hypot(p.x - e.x, p.y - e.y) <= 95 ? 1 : 0;
          petsHere.forEach(pt => { if (pt.hp > 0 && Math.hypot(pt.x - e.x, pt.y - e.y) <= 95) eCrowd++; });
          const useEStomp = !!(eSecP && eSecP.type === 'ground_stomp' && eCrowd >= 2 && (e.atk2Cd || 0) <= 0);
          const useETail = !!(eSecP && eSecP.type === 'tail_swipe' && Math.abs(eDa) > 1.35 && (e.atk2Cd || 0) <= 0);
          if (useEStomp || useETail) {
            e.atk2Cd = eSecP.cd || 2.5;
            if (window.KNG.PixelFxVFX) {
              window.KNG.PixelFxVFX.spawn(useEStomp ? 'ground-slam' : eSecP.vfxId, e.x, e.y, {
                angle: useETail ? a : 0, scale: 1.2, playbackRate: useEStomp ? 0.82 : 0.94,
                palette: eSecP.palette || 'earth', maxConcurrent: 1
              });
            }
            if (tKind === 'player' && !isPlayerImmune()) {
              applyIncomingDamageToPlayerOrMount(boostAtk * (eSecP.dmgMult || 1.35), prof.projColor || '#ff7a5e', e);
            } else if (tKind === 'pet') {
              const petDef = tgt.saddle ? 0.25 : 0;
              tgt.hp = Math.max(0, tgt.hp - boostAtk * (eSecP.dmgMult || 1.35) * (1 - petDef));
            }
            return;
          }
          if (e.atkCd > 0) return;
          e.facingAngle = a;
          e.atkCd = (e.isBoss ? 1.45 * (e.bossAtkCdMult || 1) : prof.cd) * ((e.frenzyTimer || 0) > 0 ? 0.80 : 1);
          if (state.time - (e.lastComboAt || -99) > 2.4) e.comboStep = 0;
          const eMove = (e.isBoss && prof.bossTelegraph) ? null : (window.KNG.getMeleeComboMove ? window.KNG.getMeleeComboMove(e.spec, e.comboStep || 0, false) : null);
          e.comboStep = ((e.comboStep || 0) + 1) % 2; e.lastComboAt = state.time;
          const moveMult = eMove ? (eMove.dmgMult || 1) : 1;
          tryDestroyEnvProps(e, e.spec, { active: true, radius: e.isBoss ? 92 : 60 });
          if (e.isBoss && prof.bossTelegraph) {
            if (!state.bossTelegraphs) state.bossTelegraphs = [];
            state.bossTelegraphs.push({
              x: tgt.x, y: tgt.y, r: Math.max(92, (prof.meleeReach || 112) * 0.9),
              timer: prof.bossTelegraph, maxTimer: prof.bossTelegraph, dmg: Math.round(boostAtk * 1.15), color: '#ff3b5c', attacker: e
            });
          } else {
            spawnAnatomicalFX(e, e.spec, a, tgt.x, tgt.y - 10, eMove);
          }
          if (tKind === 'player' && !e.isBoss) {
            if (!isPlayerImmune()) {
              applyIncomingDamageToPlayerOrMount(boostAtk * moveMult * (prof.style === 'ranged' ? 0.85 : 1), prof.style === 'ranged' ? prof.projColor : '#ff5e5e', e);
              if (!state.mounted) {
                if (e.element === 'fire') applyStatus(p, 'burn', 1);
                else if (e.element === 'ice') applyStatus(p, 'frost', 1);
                else if (e.element === 'poison' || e.creatureId === 'dilo' || e.creatureId === 'swamp_spider') applyStatus(p, 'poison', 1);
                else if (e.element === 'lightning' || e.creatureId === 'electric_ray') applyStatus(p, 'shock', 1);
                else if (prof.style === 'bite' && Math.random() < 0.25) applyStatus(p, 'bleed', 1);
              }
              applyCreatureMeleeCleave(e, e.spec, p, a, boostAtk * moveMult, { isWild: true, color: prof.projColor || '#ff5e5e' });
            }
          } else if (tKind === 'pet') {
            const dmg = computeArkMitigatedPetDmg(tgt, boostAtk * moveMult * getWorldRates().wildDmg);
            if (dmg > 0) { tgt.hp -= dmg; tgt.hitFlash = 0.12; tgt.lastCombatAt = state.time; tgt.lastDamagedAt = state.time; }
            if (window.KNG.ArkCreatureSkillsV222) window.KNG.ArkCreatureSkillsV222.handleThornsReflect(tgt, e, dmg, state, getSkillV222Api());
            tgt.lastAttacker = { ref: e, at: state.time };
            state.lastPetAttacker = { ref: e, at: state.time };
            spawnParticles(tgt.x, tgt.y - 10, 'dot', 4, '#ff7675');
            floater(tgt.x, tgt.y - 36, '-' + dmg, '#ff8e72');
            if (tgt.hp <= 0) {
              e.aiTarget = null;
              killTamedPetPermanently(tgt, 'bị hạ bởi ' + e.name);
            }
            applyCreatureMeleeCleave(e, e.spec, tgt, a, boostAtk * moveMult, { isWild: true, color: prof.projColor || '#ff7a5e' });
          } else if (tKind === 'wild') {
            damageEntity(tgt, boostAtk * moveMult, { attackerId: e.id, color: '#ff9966' });
            if (tgt.dead) e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.25));
          }
        }
      } else {
        // v2.3.7: Thú hoang ăn thịt/ăn tạp tự lại cạp xác gần (<=280px) để hồi HP nhẹ
        if (!e.isBoss && !e.isBaby && !e.fleeTimer && !e.sleeping &&
            window.KNG.canSpeciesEatCorpse && window.KNG.canSpeciesEatCorpse(e.spec) &&
            Array.isArray(state.corpses) && state.corpses.length > 0 && e.hp < e.maxHp * 0.98) {
          let wCorpse = null, wCD = 280;
          for (let ci = 0; ci < state.corpses.length; ci++) {
            const c = state.corpses[ci];
            if (!c || c.zoneId !== state.zoneId || c.corpseHp <= 0) continue;
            const dc = Math.hypot(c.x - e.x, c.y - e.y);
            if (dc <= wCD) { wCD = dc; wCorpse = c; }
          }
          if (wCorpse) {
            if (wCD > 46) {
              const ca = Math.atan2(wCorpse.y - e.y, wCorpse.x - e.x);
              const wOpts = { flying: e.habitat === 'air', pureAquatic: isPureAquaticSpecies(e.spec || e), radius: 14 };
              const mvWC = moveWithSlide(zone, e.x, e.y, Math.cos(ca) * sp * 0.55 * dt, Math.sin(ca) * sp * 0.55 * dt, wOpts);
              e.x = mvWC.x; e.y = mvWC.y; e.faceX = Math.cos(ca) >= 0 ? 1 : -1;
            } else {
              e.atkCd = (e.atkCd || 0) - dt;
              if (e.atkCd <= 0) {
                e.atkCd = 1.25;
                wCorpse.corpseHp = Math.max(0, wCorpse.corpseHp - Math.max(18, Math.round((e.atk || 15) * 0.7)));
                e.hp = Math.min(e.maxHp, e.hp + Math.max(4, Math.round(e.maxHp * 0.04)));
                e.eatT = 0.6;
                spawnParticles(wCorpse.x, wCorpse.y - 8, 'dot', 3, '#e83845');
                if (wCorpse.corpseHp <= 0) {
                  dropCorpseBag(wCorpse);
                  state.corpses = state.corpses.filter(x => x !== wCorpse);
                }
              }
            }
            return;
          }
        }
        e.didAggroRoar = false;
        e.wanderT -= dt;
        if (e.wanderT <= 0) { e.wanderT = 1.6 + Math.random() * 2; e.wx = (Math.random() - 0.5) * 2; e.wy = (Math.random() - 0.5) * 2; }
        const wLen = Math.hypot(e.wx, e.wy);
        if (wLen > 0.1) {
          const wPureAq = isPureAquaticSpecies(e.spec || e);
          const wOpts = { flying: e.habitat === 'air', pureAquatic: wPureAq, canClimb: window.KNG.canSpeciesClimb && window.KNG.canSpeciesClimb(e.spec), radius: 14 };
          const sepW = computeSeparation(e, state.entities, 48);
          const wAng = steerAroundObstacles(zone, e.x, e.y, Math.atan2(e.wy + sepW.y * 0.8, e.wx + sepW.x * 0.8), sp * 0.28 * dt, wOpts);
          const mvW = moveWithSlide(zone, e.x, e.y, Math.cos(wAng) * sp * 0.28 * dt, Math.sin(wAng) * sp * 0.28 * dt, wOpts);
          if (wPureAq && Math.hypot(mvW.x - e.x, mvW.y - e.y) < sp * 0.08 * dt) {
            // Pure Aquatic hit shallow shoreline -> reverse heading cleanly back to deep water!
            e.wx = -e.wx; e.wy = -e.wy; e.wanderT = 1.2;
          }
          e.x = mvW.x; e.y = mvW.y;
          if (wPureAq && !state.diving && state.terrain && state.terrain.getWaterDepth && state.terrain.getWaterDepth(e.x, e.y) < 1 && state.terrain.findNearestDeepWater) {
            const dw = state.terrain.findNearestDeepWater(e.x, e.y, 800);
            if (dw) { e.x = dw.x; e.y = dw.y; }
          }
          e.faceX = Math.cos(wAng) >= 0 ? 1 : -1;
        }
      }
    });

    if (state.eggs && state.eggs.length > 0) {
      const nowEgg = Date.now();
      for (let i = state.eggs.length - 1; i >= 0; i--) {
        if (state.eggs[i].expiresAt && state.eggs[i].expiresAt <= nowEgg) state.eggs.splice(i, 1);
      }
    }
    if (Array.isArray(state.droppedItems) && state.droppedItems.length > 0) {
      const nowDrop = Date.now();
      for (let i = state.droppedItems.length - 1; i >= 0; i--) {
        if (state.droppedItems[i].expiresAt && state.droppedItems[i].expiresAt <= nowDrop) state.droppedItems.splice(i, 1);
      }
    }
    tickCraftAndEnhance(dt);
    // Tick 0.55s Boss AoE Slam Telegraphs
    for (let i = (state.bossTelegraphs || []).length - 1; i >= 0; i--) {
      const bt = state.bossTelegraphs[i]; bt.timer -= dt;
      if (bt.attacker && (bt.attacker.dead || bt.attacker.sleeping || bt.attacker.hackable || bt.attacker.isSleeping)) {
        state.bossTelegraphs.splice(i, 1); continue;
      }
      if (bt.timer <= 0) {
        state.fx.push({ x: bt.x, y: bt.y, r: bt.r, color: bt.color, lineW: 6, life: 0.3, maxLife: 0.3 });
        state.camShake = Math.max(state.camShake || 0, 0.35);
        if (Math.hypot(p.x - bt.x, p.y - bt.y) <= bt.r && !isPlayerImmune()) {
          applyIncomingDamageToPlayerOrMount(bt.dmg, '#ff3b5c', bt.attacker);
        }
        (state.pets || []).forEach(pt => {
          if (pt.zoneId === state.zoneId && pt.hp > 0 && Math.hypot(pt.x - bt.x, pt.y - bt.y) <= bt.r) {
            const bpd = computeArkMitigatedPetDmg(pt, bt.dmg * 0.72);
            pt.hp -= bpd; pt.hitFlash = 0.12; pt.lastDamagedAt = state.time;
          }
        });
        state.bossTelegraphs.splice(i, 1);
      }
    }
    // Tick 0.35s Railgun Charge Beams
    for (let i = (state.chargeBeams || []).length - 1; i >= 0; i--) {
      const cb = state.chargeBeams[i]; cb.timer -= dt;
      if (cb.caster && (cb.caster.dead || cb.caster.sleeping || cb.caster.hackable || cb.caster.isSleeping)) {
        state.chargeBeams.splice(i, 1); continue;
      }
      if (cb.timer <= 0) {
        const tx = cb.x + Math.cos(cb.ang) * cb.range, ty = cb.y + Math.sin(cb.ang) * cb.range;
        state.fx.push({ line: true, x: cb.x, y: cb.y, tx, ty, color: cb.color || '#00f7ff', lineW: 11, life: 0.32, maxLife: 0.32 });
        state.fx.push({ line: true, x: cb.x, y: cb.y, tx, ty, color: '#ffffff', lineW: 4, life: 0.24, maxLife: 0.24 });
        state.camShake = Math.max(state.camShake || 0, 0.25);
        const lineHit = (ox, oy) => {
          const vx = tx - cb.x, vy = ty - cb.y, len2 = vx * vx + vy * vy || 1;
          const u = Math.max(0, Math.min(1, ((ox - cb.x) * vx + (oy - cb.y) * vy) / len2));
          return Math.hypot(ox - (cb.x + u * vx), oy - (cb.y + u * vy)) <= 28;
        };
        if (cb.fromPlayerPet) {
          (state.entities || []).forEach(e => {
            if (!e.dead && !e.sleeping && !e.hackable && lineHit(e.x, e.y - 10)) {
              damageEntity(e, cb.dmg, { attackerId: cb.attackerId, elem: 'lightning', color: cb.color });
              applyStatus(e, 'shock', 1, cb.attackerId);
              if (cb.knockback && !e.isDummy && !e.immovable) { e.x += Math.cos(cb.ang) * cb.knockback * 0.45; e.y += Math.sin(cb.ang) * cb.knockback * 0.45; }
            }
          });
        } else if (cb.isWild) {
          if (lineHit(p.x, p.y - 10) && !isPlayerImmune()) {
            applyIncomingDamageToPlayerOrMount(cb.dmg, cb.color, cb.caster);
            if (!state.mounted) applyStatus(p, 'shock', 1, cb.attackerId);
            if (cb.knockback) { p.x += Math.cos(cb.ang) * cb.knockback * 0.4; p.y += Math.sin(cb.ang) * cb.knockback * 0.3; }
          }
          (state.pets || []).forEach(pt => {
            if (pt.zoneId === state.zoneId && pt.hp > 0 && lineHit(pt.x, pt.y - 10)) {
              const rpd = computeArkMitigatedPetDmg(pt, cb.dmg * 0.78);
              pt.hp -= rpd; pt.hitFlash = 0.14; pt.lastDamagedAt = state.time;
            }
          });
        }
        state.chargeBeams.splice(i, 1);
      }
    }
    // Tick Expanding Cone Breath Streams (Dragon fire/ice & Acid fans)
    for (let i = (state.breathCones || []).length - 1; i >= 0; i--) {
      const bc = state.breathCones[i];
      if (bc.caster && (bc.caster.dead || bc.caster.sleeping || bc.caster.hackable || bc.caster.isSleeping)) {
        state.breathCones.splice(i, 1); continue;
      }
      bc.timer -= dt; bc.tickCd -= dt;
      if (bc.caster && bc.caster.x !== undefined && !bc.caster.dead) {
        bc.x = bc.caster.x; bc.y = bc.caster.y - 12;
      }
      if (bc.tickCd <= 0) {
        bc.tickCd = 0.14;
        const inCone = (tx, ty, tgtR) => {
          const rad = tgtR || 0;
          const attR = bc.attackerR || 0;
          const d = Math.hypot(tx - bc.x, ty - bc.y);
          if (d <= attR + rad + 22) return true;
          if (d > bc.range + attR + rad) return false;
          let da = Math.atan2(ty - bc.y, tx - bc.x) - bc.ang;
          while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          return Math.abs(da) <= bc.halfAngle;
        };
        if (bc.fromPlayerPet) {
          (state.entities || []).forEach(e => {
            if (!e.dead && !e.sleeping && !e.hackable && inCone(e.x, e.y, getBodyRadius(e, e.spec))) {
              damageEntity(e, bc.dmg, { attackerId: bc.attackerId, color: bc.color });
              if (bc.status) applyStatus(e, bc.status, 1, bc.attackerId);
              if (bc.status2) applyStatus(e, bc.status2, 1, bc.attackerId);
            }
          });
        } else if (bc.isWild) {
          if (inCone(p.x, p.y, 14) && !isPlayerImmune()) {
            applyIncomingDamageToPlayerOrMount(bc.dmg, bc.color, bc.caster);
            if (!state.mounted) {
              if (bc.status) applyStatus(p, bc.status, 1, bc.attackerId);
              if (bc.status2) applyStatus(p, bc.status2, 1, bc.attackerId);
            }
          }
          (state.pets || []).forEach(pt => {
            if (pt.zoneId === state.zoneId && pt.hp > 0 && inCone(pt.x, pt.y, getBodyRadius(pt, window.KNG.CREATURE_MAP[pt.creatureId]))) {
              pt.hp -= Math.round(bc.dmg * 0.72); pt.hitFlash = 0.08;
            }
          });
        }
      }
      if (bc.timer <= 0) state.breathCones.splice(i, 1);
    }
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.parabolic) {
        pr.prog = Math.min(1, (pr.prog || 0) + dt / Math.max(0.1, pr.dur || 0.6));
        pr.x = pr.startX + (pr.targetX - pr.startX) * pr.prog;
        pr.y = pr.startY + (pr.targetY - pr.startY) * pr.prog;
        pr.zHeight = 4 * (pr.peakZ || 68) * pr.prog * (1 - pr.prog);
        if (pr.prog >= 1) {
          const sr = pr.splashR || 64;
          state.fx.push({ kind: 'ground_crack', x: pr.x, y: pr.y, r: sr, color: pr.color || '#ff6a26', life: 0.34, maxLife: 0.34 });
          state.fx.push({ x: pr.x, y: pr.y, r: sr, color: pr.color || '#ff6a26', lineW: 5, life: 0.28, maxLife: 0.28 });
          spawnParticles(pr.x, pr.y, 'dot', 10, pr.color || '#ff6a26');
          if (pr.fromPlayerPet) {
            (state.entities || []).forEach(e => {
              if (!e.dead && !e.sleeping && !e.hackable && Math.hypot(e.x - pr.x, e.y - pr.y) <= sr) {
                damageEntity(e, pr.dmg, { attackerId: pr.attackerId, elem: pr.elem, color: pr.color });
                if (pr.status) applyStatus(e, pr.status, 1, pr.attackerId);
                if (pr.status2) applyStatus(e, pr.status2, 1, pr.attackerId);
                if (pr.slow45) e.slowTimer = Math.max(e.slowTimer || 0, 3.5);
              }
            });
          } else if (pr.fromWild) {
            if (Math.hypot(p.x - pr.x, p.y - pr.y) <= sr && !isPlayerImmune()) {
              applyIncomingDamageToPlayerOrMount(pr.dmg, pr.color || '#ff6a26', null);
              if (!state.mounted) {
                if (pr.status) applyStatus(p, pr.status, 1, pr.attackerId);
                if (pr.status2) applyStatus(p, pr.status2, 1, pr.attackerId);
              }
            }
            (state.pets || []).forEach(pt => {
              if (pt.zoneId === state.zoneId && pt.hp > 0 && Math.hypot(pt.x - pr.x, pt.y - pr.y) <= sr) {
                pt.hp -= Math.round(pr.dmg * 0.78); pt.hitFlash = 0.12;
              }
            });
          }
          state.projectiles.splice(i, 1);
        }
        continue;
      }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      let hit = false;
      // Obstacle blocking for creature special projectiles (rocks/tree trunks/structures)
      if (pr.blockByObstacles && collidesAt(zone, pr.x, pr.y, { flying: false, canClimb: false, radius: 4 }).hit) {
        spawnParticles(pr.x, pr.y, 'dot', 4, pr.color || '#ffe866');
        hit = true;
      }
      if (!hit && pr.fromWild) {
        if (Math.hypot(p.x - pr.x, p.y - pr.y) < 22 && !isPlayerImmune()) {
          applyIncomingDamageToPlayerOrMount(pr.dmg, pr.color || '#ff5e5e', null);
          if (!state.mounted) {
            if (pr.status) applyStatus(p, pr.status, 1, pr.attackerId);
            if (pr.status2) applyStatus(p, pr.status2, 1, pr.attackerId);
          }
          hit = true;
        }
        if (!hit) {
          for (const pt of (state.pets || [])) {
            if (pt.zoneId === state.zoneId && pt.hp > 0 && !(state.mounted && state.activePet === pt) && Math.hypot(pt.x - pr.x, pt.y - pr.y) < 24) {
              pt.hp -= Math.round(pr.dmg * 0.78); pt.hitFlash = 0.12;
              hit = true; break;
            }
          }
        }
      } else if (!hit) {
        for (const e of state.entities) {
          if (!e.dead && (!pr.fromPlayerPet || (!e.sleeping && !e.hackable)) && Math.hypot(e.x - pr.x, e.y - pr.y) < 28 * (e.scale || 1)) {
            if (pr.snareId) {
              if (e.isBoss) {
                floater(e.x, e.y - 44, '🛡️ Boss miễn nhiễm trói!', '#ffd35c');
              } else if ((e.snareImmuneTimer || 0) > 0) {
                floater(e.x, e.y - 44, `⏳ Kháng trói (${Math.ceil(e.snareImmuneTimer)}s)`, '#9aa5b4');
              } else {
                const req = window.KNG.getSnareRequirement ? window.KNG.getSnareRequirement(e.spec) : { tier: 1, label: 'Bola' };
                if (req.tier > (pr.snareTier || 1)) {
                  floater(e.x, e.y - 44, '⚠️ Sinh vật quá lớn — cần Lưới cỡ lớn hơn!', '#ff8a65');
                } else {
                  e.snaredTimer = pr.snareDur || 12;
                  e.snareKind = pr.snareId;
                  e.chargeState = null;
                  spawnParticles(e.x, e.y - 8, 'dot', 8, pr.color || '#d9b57e');
                  floater(e.x, e.y - 44, `🪢 ĐÃ TRÓI (${e.snaredTimer}s)!`, '#7ef2ff');
                }
              }
              hit = true;
              break;
            }
            if (pr.pierce && pr.hitIds && pr.hitIds.includes(e.id)) continue;
            damageEntity(e, pr.dmg, { attackerId: pr.attackerId, elem: pr.elem, torpor: pr.torpor, emp: pr.emp, crit: pr.crit, armorPierce: pr.armorPierce, color: pr.color });
            if (pr.status) applyStatus(e, pr.status, 1, pr.attackerId);
            if (pr.status2) applyStatus(e, pr.status2, 1, pr.attackerId);
            if (pr.slow45) e.slowTimer = Math.max(e.slowTimer || 0, 3.5);
            if (pr.harpoon) { e.x += (p.x - e.x) * 0.28; e.y += (p.y - e.y) * 0.28; }
            if (pr.chainLightning) {
              let prevX = e.x, prevY = e.y - 10, chained = 0;
              const seen = new Set([e.id]);
              while (chained < 2) {
                let nextT = null, nd = 185;
                (state.entities || []).forEach(o => {
                  if (o.dead || seen.has(o.id) || (pr.fromPlayerPet && (o.sleeping || o.hackable))) return;
                  const d = Math.hypot(o.x - prevX, o.y - prevY);
                  if (d < nd) { nd = d; nextT = o; }
                });
                if (!nextT) break;
                seen.add(nextT.id); chained++;
                if (window.KNG.PixelFxVFX) window.KNG.PixelFxVFX.spawnBeam('chain-lightning', prevX, prevY, nextT.x, nextT.y - 10, { palette: 'lightning' });
                state.fx.push({ line: true, x: prevX, y: prevY, tx: nextT.x, ty: nextT.y - 10, color: '#5ef2ff', lineW: 4, life: 0.2, maxLife: 0.2 });
                damageEntity(nextT, Math.round(pr.dmg * 0.6), { attackerId: pr.attackerId, elem: 'lightning', color: '#5ef2ff' });
                applyStatus(nextT, 'shock', 1, pr.attackerId);
                prevX = nextT.x; prevY = nextT.y - 10;
              }
            }
            if (pr.splashR > 0) {
              if (window.KNG.PixelFxVFX) {
                const spId = pr.elem === 'ice' ? 'frost-nova'
                  : pr.elem === 'poison' || pr.elem === 'acid' ? 'acid-splash'
                    : pr.emp ? 'emp-blast'
                      : pr.elem === 'shadow' ? 'dark-explosion' : 'big-explosion';
                window.KNG.PixelFxVFX.spawn(spId, pr.x, pr.y, { scale: Math.max(0.75, Math.min(1.6, pr.splashR / 72)), palette: pr.elem || 'fire', state, shake: 0.16 });
              }
              state.fx.push({ x: pr.x, y: pr.y, r: pr.splashR, color: pr.color, lineW: 4, life: 0.24, maxLife: 0.24 });
              (state.entities || []).forEach(o => {
                if (o !== e && !o.dead && (!pr.fromPlayerPet || (!o.sleeping && !o.hackable)) && Math.hypot(o.x - pr.x, o.y - pr.y) <= pr.splashR) {
                  damageEntity(o, Math.round(pr.dmg * 0.55), { attackerId: pr.attackerId, elem: pr.elem, color: pr.color });
                  if (pr.status) applyStatus(o, pr.status, 1, pr.attackerId);
                }
              });
            }
            if (pr.pierce) {
              if (!pr.hitIds) pr.hitIds = [];
              pr.hitIds.push(e.id);
            } else { hit = true; break; }
          }
        }
      }
      if (hit || pr.life <= 0) state.projectiles.splice(i, 1);
    }
    for (let i = state.fx.length - 1; i >= 0; i--) { state.fx[i].life -= dt; if (state.fx[i].life <= 0) state.fx.splice(i, 1); }
    for (let i = (state.particles || []).length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.ay || 0) * dt; pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i]; f.x += (f.vx || 0) * dt; f.y += f.vy * dt; f.vy += (f.ay || 0) * dt; f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    updateAutoBossHUD(dt);

    (zone.portals || []).forEach(pt => {
      if (Math.hypot(pt.x - p.x, pt.y - p.y) < 32 && !state.portalCooldown) {
        state.portalCooldown = 1.2; enterZone(pt.target, pt.tx, pt.ty, { isPortal: true });
      }
    });
    if (state.portalCooldown > 0) state.portalCooldown = Math.max(0, state.portalCooldown - dt);
    if (state.petWheelTarget) positionRadialWheel(state.petWheelTarget);
    // Gentle off-screen ecological respawn every 16-20s (never pops in near camera!)
    if (!zone.safeZone && !zone.isCave && zone.creatures && zone.creatures.length) {
      state.ecoRespawnCd = (state.ecoRespawnCd === undefined ? 18 : state.ecoRespawnCd) - dt;
      if (state.ecoRespawnCd <= 0) {
        state.ecoRespawnCd = 16 + Math.random() * 4;
        const aliveCnt = (state.entities || []).filter(e => !e.dead).length;
        const cap = getZoneTargetPop(zone);
        if (aliveCnt < Math.floor(cap * 0.85)) {
          const sp = spawnEntitiesForZone(zone, Math.min(2, cap - aliveCnt), { minDistFromPlayer: 1100, existingEntities: state.entities });
          state.entities.push(...sp.ents);
        }
      }
    }
    resolveCreatureCollisions(zone);
    // Dynamic World Event scheduler (every 6-9 min real time; respects worldEvents toggle)
    if (getWorldSettings().worldEvents) {
      if (state.nextWorldEventAt === undefined) state.nextWorldEventAt = state.time + 360 + Math.random() * 180;
      if (state.worldEvent && state.time >= state.worldEvent.endsAt) {
        toast(`Sự kiện ${state.worldEvent.name} đã kết thúc.`, 'info');
        state.worldEvent = null;
        state.nextWorldEventAt = state.time + 360 + Math.random() * 180;
      } else if (!state.worldEvent && state.time >= state.nextWorldEventAt) {
        triggerWorldEvent();
      }
    } else if (state.worldEvent) {
      state.worldEvent = null;
    }
    window.KNG.MP.tick(dt, state);
    if (window.KNG.MP.interpolatePeers) window.KNG.MP.interpolatePeers(dt, state);
    // Boss empty-zone reset guard (> 45s with no player within 1100px)
    (state.entities || []).forEach(ent => {
      if (!ent.isBoss || ent.dead) return;
      if (Math.hypot(ent.x - p.x, ent.y - p.y) > 1100) {
        ent.noPlayerSec = (ent.noPlayerSec || 0) + dt;
        if (ent.noPlayerSec > 45 && ent.hp < ent.maxHp) { ent.hp = ent.maxHp; ent.aiTarget = null; }
      } else {
        ent.noPlayerSec = 0;
      }
    });
    // Footstep SFX synced with terrain surface
    if (window.KNG.Audio && Math.hypot(p.vx || 0, p.vy || 0) > 25 && !state.flying) {
      const sf = (state.swimming || state.diving) ? 'water' : (zone.isCave || zone.id === 'steel_ruins' || zone.id === 'snow_peaks') ? 'stone' : 'grass';
      window.KNG.Audio.play('step', { surface: sf });
    }
  }

  function getNearActivePet() {
    if (state.mounted) return null;
    let best = null, bd = Infinity;
    (state.pets || []).forEach(pet => {
      if (pet.zoneId !== state.zoneId) return;
      const sp = window.KNG.CREATURE_MAP[pet.creatureId];
      const ed = getEdgeDistToPlayer(pet, sp);
      if (ed <= MAX_INTERACT_DIST && ed < bd) { bd = ed; best = pet; }
    });
    return best;
  }

  function positionRadialWheel(pet) {
    const el = document.getElementById('radial-wheel');
    if (!el || !pet || el.classList.contains('hidden')) return;
    const sx = viewW / 2 + (pet.x - state.camX);
    const sy = viewH / 2 + (pet.y - 16 - state.camY);
    const pad = 122;
    const cx = Math.max(pad, Math.min(window.innerWidth - pad, sx));
    const cy = Math.max(pad + 10, Math.min(window.innerHeight - pad, sy));
    el.style.left = Math.round(cx) + 'px';
    el.style.top = Math.round(cy) + 'px';
  }

  function closeRadialWheel() {
    const el = document.getElementById('radial-wheel');
    if (el) el.classList.add('hidden');
    state.petWheelTarget = null;
  }

  function openRadialWheel(pet) {
    if (!pet) return;
    const el = document.getElementById('radial-wheel');
    if (!el) return;
    state.petWheelTarget = pet;
    const mm = pet.moveMode || 'follow';
    const cs = pet.combatStance || 'neutral';
    const stances = window.KNG.Taming.COMBAT_STANCES;
    const curCs = stances.find(x => x.id === cs) || stances[1];

    const spR = window.KNG.CREATURE_MAP[pet.creatureId] || {};
    const canRideR = !!(window.KNG.canSpeciesRide ? window.KNG.canSpeciesRide(spR, pet) : spR.rideable !== false);
    const actions = [
      { id: 'inv', icon: '🎒', label: 'Kho Đồ', cls: '' },
      ...(canRideR ? [{ id: 'mount', icon: '🐎', label: (state.mounted && state.activePet && state.activePet.uid === pet.uid) ? 'Xuống yên' : 'Lên cưỡi', cls: '' }] : []),
      { id: 'follow', icon: '👣', label: mm === 'stay' ? 'Đi theo' : (mm === 'follow' ? 'Đứng yên' : 'Đi dạo'), cls: mm === 'stay' ? 'active' : '' },
      { id: 'ignore_whistle', icon: pet.ignoreWhistles ? '🔕' : '🔔', label: pet.ignoreWhistles ? 'Đang lờ còi' : 'Phớt lờ còi', cls: pet.ignoreWhistles ? 'active' : '' },
      { id: 'dist', icon: '📏', label: `KC: ${pet.followDist === 'near' ? 'Gần' : pet.followDist === 'far' ? 'Xa' : 'Vừa'}`, cls: '' },
      { id: 'stance', icon: curCs.icon, label: curCs.label.split(' ').slice(0, 2).join(' '), cls: '' },
      { id: 'feed', icon: '🍖', label: 'Cho ăn', cls: '' },
      { id: 'recall', icon: '❄', label: 'Cryopod', cls: 'rad-warn' },
      { id: 'release', icon: '🕊', label: 'Thả', cls: 'rad-warn' },
      { id: 'rename', icon: '⚙', label: 'Đổi tên', cls: '' }
    ];

    const r = 68;
    const btnsHtml = actions.map((a, idx) => {
      const ang = -Math.PI / 2 + idx * (Math.PI * 2 / actions.length);
      const bx = Math.round(Math.cos(ang) * r);
      const by = Math.round(Math.sin(ang) * r);
      return `<button class="rad-btn ${a.cls}" data-rad="${a.id}" style="left:${bx}px;top:${by}px" title="${a.label}">
        <span class="rad-ic">${a.icon}</span><span class="rad-lb">${a.label}</span>
      </button>`;
    }).join('');

    el.innerHTML = `<div class="rad-ring"></div>
      <div class="rad-title">${window.KNG.Taming.getBehaviorIcons(pet)} ${escHtml(pet.name)}</div>
      ${btnsHtml}
      <button class="rad-center" data-rad="close" title="Đóng">✕</button>`;
    el.classList.remove('hidden');
    positionRadialWheel(pet);

    el.querySelectorAll('[data-rad]').forEach(btn => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.rad;
        if (act === 'mount') { state.activePet = pet; closeRadialWheel(); toggleMount(); }
        else if (act === 'inv') { closeRadialWheel(); openModal('pet_detail', pet); }
        else if (act === 'rename') {
          closeRadialWheel();
          const nn = prompt('Nhập tên mới cho thú:', pet.name);
          if (nn && nn.trim()) { pet.name = nn.trim().slice(0, 22); saveGame(true); updateHUD(); toast(`✏️ Đã đổi tên thành ${pet.name}`, 'good'); }
        } else if (act === 'follow' || act === 'stay' || act === 'wander') {
          const nxtMode = (act === 'follow' && mm === 'follow') ? 'stay' : (act === 'follow' && mm === 'stay') ? 'follow' : act;
          pet.moveMode = nxtMode;
          if (nxtMode === 'stay' || nxtMode === 'wander') { pet.anchorX = pet.x; pet.anchorY = pet.y; }
          toast(`${window.KNG.Taming.getBehaviorIcons(pet)} ${pet.name}: ${nxtMode === 'follow' ? 'Đi theo' : nxtMode === 'stay' ? 'Đứng yên' : 'Đi dạo'}!`, 'good');
          saveGame(true); closeRadialWheel();
        } else if (act === 'stance') {
          const i = stances.findIndex(x => x.id === (pet.combatStance || 'neutral'));
          const nxt = stances[(i + 1) % stances.length];
          pet.combatStance = nxt.id;
          toast(`${nxt.icon} ${pet.name}: Thái độ ${nxt.label}`, 'info');
          saveGame(true); openRadialWheel(pet);
        } else if (act === 'ignore_whistle') {
          pet.ignoreWhistles = !pet.ignoreWhistles;
          toast(pet.ignoreWhistles ? `🔕 ${pet.name}: Bật Phớt lờ còi!` : `🔔 ${pet.name}: Nghe lệnh còi trở lại.`, 'info');
          saveGame(true); openRadialWheel(pet);
        } else if (act === 'dist') {
          const order = ['near', 'med', 'far'];
          const cur = pet.followDist || 'med';
          pet.followDist = order[(order.indexOf(cur) + 1) % order.length];
          toast(`📏 ${pet.name}: Khoảng cách ${pet.followDist === 'near' ? 'Gần' : pet.followDist === 'far' ? 'Xa' : 'Vừa'}`, 'info');
          saveGame(true); openRadialWheel(pet);
        } else if (act === 'feed') {
          const spF = window.KNG.CREATURE_MAP[pet.creatureId] || {};
          const fed = (_arkWS && _arkWS.forceFeedPet) ? _arkWS.forceFeedPet(pet, spF).ate : window.KNG.Taming.petAutoEatFromInv(pet, spF);
          toast(fed ? `🍖 ${pet.name} đã ăn!` : 'Đã đầy HP/Đói hoặc kho thú hết thức ăn.', fed ? 'good' : 'info');
          saveGame(true); closeRadialWheel();
        } else if (act === 'release') {
          closeRadialWheel();
          confirmReleasePetToWild(pet);
        } else if (act === 'recall') {
          if (pet.dead || pet.hp <= 0) {
            toast('⛔ Không thể thu xác thú đã chết vào Cryopod!', 'bad');
            closeRadialWheel(); return;
          }
          pet.zoneId = null; pet.statusEffects = {};
          if (state.activePet && state.activePet.uid === pet.uid) { state.activePet = null; state.mounted = false; state.flying = false; state.grabbedEntity = null; }
          toast(`❄ Đã thu ${pet.name} vào Cryopod! (Đóng băng không đói)`, 'info');
          saveGame(true); closeRadialWheel(); updateHUD();
        } else {
          closeRadialWheel();
        }
      };
    });
  }
  window.KNG.openCreatureRadialWheel = openRadialWheel;
  window.KNG.openRadialWheel = openRadialWheel;
  window.KNG.executeWhistleAim = executeWhistleAim;

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    curDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(viewW * curDpr);
    canvas.height = Math.round(viewH * curDpr);
    canvas.style.width = viewW + 'px';
    canvas.style.height = viewH + 'px';
    ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
    if (state && window.KNG.ZONES[state.zoneId]) clampCamera(window.KNG.ZONES[state.zoneId]);
  }

  function isSinglePlayerMode() {
    return !window.KNG.ActiveWorld || window.KNG.ActiveWorld.mode === 'single';
  }
  function syncSinglePauseUI() {
    const single = isSinglePlayerMode();
    if (!single && manualPaused) manualPaused = false;
    const btn = document.getElementById('btn-pause-single');
    if (btn) {
      btn.classList.toggle('hidden', !single);
      btn.textContent = manualPaused ? '▶️' : '⏸️';
      btn.classList.toggle('is-paused', manualPaused);
      btn.title = manualPaused ? 'Tiếp tục trò chơi (Chơi Đơn)' : 'Tạm dừng trò chơi (Chơi Đơn)';
    }
    const banner = document.getElementById('single-pause-banner');
    if (banner) banner.classList.toggle('hidden', !(single && manualPaused && !currentModal));
  }
  function toggleManualPause(forceVal) {
    if (!isSinglePlayerMode()) return;
    manualPaused = typeof forceVal === 'boolean' ? forceVal : !manualPaused;
    if (!manualPaused) { lastTs = 0; frameAccum = 0; }
    syncSinglePauseUI();
    if (window.KNG.Audio) window.KNG.Audio.play('click');
  }

  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const isSingleMode = isSinglePlayerMode();
    const isPaused = isSingleMode && (manualPaused || !!currentModal);
    let rawDt = 0;
    if (isPaused) {
      _wasLoopPaused = true;
      frameAccum = 0;
      lastTs = ts;
    } else {
      if (_wasLoopPaused) {
        _wasLoopPaused = false;
        lastTs = ts;
        frameAccum = 0;
        rawDt = 0;
      } else {
        rawDt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
      }
      const fm = state.settings.fpsMode || (state.settings.fps30 ? '30' : 'max');
      if (fm === '30' || fm === '60') {
        const targetStep = fm === '30' ? 1 / 31 : 1 / 61;
        frameAccum += rawDt;
        if (frameAccum < targetStep) return;
        step(frameAccum); frameAccum = 0;
      } else {
        const smoothDt = (window.KNG.FramePacingOptimizer && window.KNG.FramePacingOptimizer.smoothDeltaTime)
          ? window.KNG.FramePacingOptimizer.smoothDeltaTime(rawDt)
          : rawDt;
        step(smoothDt);
      }
    }
    let doCanvasRender = true;
    if (currentModal) {
      _modalRenderSkip = (_modalRenderSkip + 1) % 3;
      doCanvasRender = (_modalRenderSkip === 0);
    } else {
      _modalRenderSkip = 0;
    }
    if (doCanvasRender) {
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
      window.KNG.Render.render(ctx, state, viewW, viewH);
    }
    if (ts - _lastMiniTs >= 64) {
      _lastMiniTs = ts;
      if (!currentModal) window.KNG.Render.renderMinimap(miniCanvas, state);
    }
    const hudInterval = currentModal ? 250 : 55;
    if (ts - _lastHudTs >= hudInterval) {
      _lastHudTs = ts;
      updateHUD();
    }
    fpsCount++; fpsTimer += rawDt;
    if (fpsTimer >= 0.8) { curFps = Math.round(fpsCount / fpsTimer); fpsCount = 0; fpsTimer = 0; }
  }

  function teleportToZoneSafe(zId) {
    const tz = window.KNG.ZONES[zId];
    if (!tz) return;
    const wpSt = (tz.structures || []).find(s => s.type === 'waypoint');
    closeModal();
    state.tpPassThroughTimer = 1.6;
    if (wpSt) {
      let lp = { x: wpSt.x, y: wpSt.y + 104 };
      const radii = [100, 128, 160];
      let found = false;
      for (let ri = 0; ri < radii.length && !found; ri++) {
        const rad = radii[ri];
        for (let ai = 0; ai < 16; ai++) {
          const ang = Math.PI / 2 + (ai / 16) * Math.PI * 2;
          const candX = Math.round(wpSt.x + Math.cos(ang) * rad);
          const candY = Math.round(wpSt.y + Math.sin(ang) * rad);
          if (Math.hypot(candX - wpSt.x, candY - wpSt.y) >= 95 && !collidesAt(tz, candX, candY, { radius: 16 }).hit) {
            lp = { x: candX, y: candY };
            found = true;
            break;
          }
        }
      }
      enterZone(zId, lp.x, lp.y, { isTeleport: true });
    } else {
      enterZone(zId, undefined, undefined, { isTeleport: true });
    }
  }

  let _modalRenderSkip = 0;
  const _saveOnCloseModals = new Set(['bag', 'vault', 'campfire', 'smelter', 'craft_workbench', 'craft_alchemy', 'mecha_foundry', 'pet_detail', 'dino_inv', 'enhance', 'shop']);
  function closeModal() {
    if (currentModal && _saveOnCloseModals.has(currentModal)) saveGame(true);
    _modalRenderSkip = 0;
    document.getElementById('modal-overlay').classList.add('hidden');
    if (document.body) {
      document.body.classList.remove('knhd-modal-hotbar-keep', 'knhd-modal-hide-hotbar');
    }
    const mb = document.getElementById('modal-box');
    if (mb) mb.classList.remove('ark-split-mode');
    currentModal = null;
    lastTs = 0;
    frameAccum = 0;
    syncSinglePauseUI();
  }

  function openModal(type, extra) {
    if (window.KNG.isDraggingItem) return;
    if (type === 'craft') type = 'craft_workbench';
    // Opening Bag while mounted opens the 3-column ARK Split Inventory with the mount
    if (type === 'bag' && extra !== 'force_player' && state.mounted && state.activePet) {
      type = 'pet_detail'; extra = state.activePet;
    }
    const ov = document.getElementById('modal-overlay'), title = document.getElementById('modal-title'), body = document.getElementById('modal-content');
    const isSameModal = (currentModal === type && !!ov && !ov.classList.contains('hidden'));
    const prevBodyScroll = (isSameModal && body) ? (body.scrollTop || 0) : 0;
    const prevBodyScrollLeft = (isSameModal && body) ? (body.scrollLeft || 0) : 0;
    const prevIdScrolls = {};
    const prevChildScrolls = [];
    if (isSameModal && body && typeof body.querySelectorAll === 'function') {
      body.querySelectorAll('*').forEach(el => {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 || el.scrollTop > 0 || el.scrollLeft > 0) {
          if (el.id) prevIdScrolls[el.id] = { top: el.scrollTop || 0, left: el.scrollLeft || 0 };
          else prevChildScrolls.push({ top: el.scrollTop || 0, left: el.scrollLeft || 0 });
        }
      });
    }
    currentModal = type;
    const isArk3 = (type === 'pet_detail' || type === 'bag' || type === 'craft_workbench' || type === 'craft_alchemy' || type === 'mecha_foundry' || type === 'vault' || type === 'campfire' || type === 'worldmap');
    const keepHotbar = (type === 'bag' || type === 'vault' || type === 'campfire' || type === 'craft_workbench' || type === 'craft_alchemy' || type === 'mecha_foundry' || type === 'pet_detail' || type === 'dino_inv');
    if (document.body) {
      document.body.classList.toggle('knhd-modal-hotbar-keep', keepHotbar);
      document.body.classList.toggle('knhd-modal-hide-hotbar', !keepHotbar);
    }
    const mbEl = document.getElementById('modal-box');
    if (mbEl) mbEl.classList.toggle('ark-split-mode', isArk3);
    ov.classList.remove('hidden');
    syncSinglePauseUI();
    if ((type === 'craft_workbench' || type === 'craft_alchemy' || type === 'mecha_foundry') && extra !== 'keep_tab') arkLeftTab = 'craft';
    else if (type === 'bag' && extra !== 'keep_tab') arkLeftTab = 'inv';

    try {
    if (type === 'menu') {
      title.textContent = '☰ Menu Tính Năng Mở Rộng';
      const items = [
        ['shop', '🏪', 'Cửa Hàng Vàng'],
        ['bestiary', '📖', 'Sổ Tay & Bản Đồ (M)'],
        ['quests', '📅', 'Nhiệm Vụ Ngày (J)'],
        ['tribe', '🏰', 'Bộ Lạc & Tổ Đội (L)'],
        ['giftcode', '🎁', 'Giftcode'],
        ['rank', '🏆', 'Bảng Xếp Hạng'],
        ['camp', '⛺', 'Doanh Trại'],
        ['enhance', '✨', 'Cường Hóa (+15)'],
        ['guide', '❓', 'Cẩm Nang (H)'],
        ['whistle', '📣', 'Còi Lệnh Thú (V)'],
        ['stats', '📊', 'Chỉ Số (C)'],
        ['_save', '💾', 'Lưu Ngay'],
        ['_logout', '🚪', 'Đăng Xuất / Đổi TK']
      ];
      body.innerHTML = `<div class="menu-grid">` + items.map(([k, ic, lb]) =>
        `<button class="menu-tile" data-mgo="${k}"><span class="mt-ic">${ic}</span><span>${lb}</span></button>`
      ).join('') + `</div>`;
      body.querySelectorAll('[data-mgo]').forEach(b => b.onclick = () => {
        if (b.dataset.mgo === '_save') { saveGame(false); closeModal(); }
        else if (b.dataset.mgo === '_logout') { saveGame(true); window.KNG.Auth.logout(); location.reload(); }
        else openModal(b.dataset.mgo);
      });
    } else if (type === 'stats') {
      const p = state.player;
      const cap = getPlayerMaxLevel();
      const defBosses = Array.isArray(p.defeatedBosses) ? p.defeatedBosses : [];
      title.textContent = `📊 Chỉ Số Tiềm Năng — ${p.name} [Lv.${p.lv}/${cap}]`;
      const defs = [
        ['hp','❤️ Sinh Lực','+28 HP'],
        ['sta','⚡ Thể Lực','+14 STA'],
        ['food','🍖 Độ No','+20 Đói'],
        ['oxy','🫧 Dung Tích Phổi','+30 O₂'],
        ['weight','⚖️ Sức Nặng','+35 kg'],
        ['atk','⚔️ Sát Thương','+5 & +4% ATK'],
        ['spd','🏃 Tốc Độ Chạy','+3% SPD'],
        ['craft','🔨 Tốc Chế Tạo','+20% Tốc chế & +2% kháng DoT']
      ];
      const bossIcons = { boss_arachne: ['🕷️','Arachne'], boss_wendigo: ['❄️','Wendigo'], boss_ignis_rex: ['🔥','Ignis'], boss_leviathan: ['🐙','Leviathan'], boss_chronos_prime: ['⚡','Chronos'] };
      const badgesHtml = `<div class="boss-badge-strip">` + BOSS_ORDER.map(bid => {
        const lit = defBosses.includes(bid);
        const bp = state.bossProgress && state.bossProgress[bid];
        const alphaClr = !!(bp && bp.alpha);
        const [ic, nm] = bossIcons[bid];
        const statusIc = alphaClr ? '🔴👑' : (lit ? '✓' : '🔒');
        const ttl = alphaClr ? 'Đã chinh phục độ khó Khó (Alpha)!' : (lit ? 'Đã đột phá (+40 Lv Cap)' : 'Chưa hạ Boss');
        return `<span class="boss-seal-badge ${lit?'lit':''} ${alphaClr?'alpha':''}" title="${ttl}">${ic} ${nm} ${statusIc}</span>`;
      }).join('') + `</div>`;
      const multHtml = `<div class="stat-mult-bar">` + [[1,'x1'],[5,'x5'],[10,'x10'],['max','MAX']].map(([mv, lb]) =>
        `<button class="pixel-btn ${statAllocMult===mv?'gold':''}" data-smult="${mv}">${lb}</button>`
      ).join('') + `</div>`;
      const addLabel = statAllocMult === 'max' ? `+MAX` : `+${statAllocMult}`;
      const canFreeReset = !!state.isAdmin;
      const hasTonic = (state.inv.mindwipe_tonic || 0) > 0;
      const canPayAlt = p.gold >= 1000 && (state.inv.crystal || 0) >= 5;
      const resetCostTxt = canFreeReset ? 'Miễn phí (GM)' : hasTonic ? '1 Thuốc Tái Thiết' : '1000G + 5 Pha Lê';
      const resetBox = showResetConfirm ? `<div class="reset-confirm-box">
        <div style="font-size:11px;margin-bottom:4px"><b>Xác nhận Tẩy Điểm?</b> (${resetCostTxt})<br><small>Hoàn trả 100% điểm theo Lv.${p.lv} — Giữ nguyên vĩnh viễn Bản Vẽ Boss!</small></div>
        <div class="form-row">
          <button class="pixel-btn gold" id="rs-only">Chỉ Reset Chỉ Số</button>
          <button class="pixel-btn cyan" id="rs-both">Reset Chỉ Số + Học Thức</button>
          <button class="pixel-btn" id="rs-cancel">Hủy</button>
        </div>
      </div>` : '';
      body.innerHTML = `<p>Điểm Tiềm Năng: <b style="color:var(--gold)">${p.statPts}</b> | Học Thức: <b style="color:var(--cyan)">${p.techPts}</b> | Vàng: <b style="color:var(--gold)">${p.gold}G</b></p>` +
        badgesHtml + multHtml +
        defs.map(([k,l,d]) => `<div class="stat-row"><span><b>${l}</b> (${p.stats[k]||0}) — <small>${d}</small></span><button class="pixel-btn gold" data-st="${k}" ${p.statPts<=0?'disabled':''}>${addLabel}</button></div>`).join('') +
        resetBox +
        `<div class="form-row" style="margin-top:8px">
          <button class="pixel-btn danger" id="btn-reset-stats">🔄 Reset Điểm</button>
          <button class="pixel-btn cyan" id="go-hero">Đổi Tướng</button>
          <button class="pixel-btn" id="go-tech">🧠 Học Thức</button>
        </div>`;
      body.querySelectorAll('[data-smult]').forEach(b => b.onclick = () => {
        statAllocMult = b.dataset.smult === 'max' ? 'max' : Number(b.dataset.smult);
        openModal('stats');
      });
      body.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
        if (p.statPts <= 0) return;
        const n = Math.min(p.statPts, statAllocMult === 'max' ? p.statPts : Number(statAllocMult));
        p.statPts -= n; p.stats[b.dataset.st] = (p.stats[b.dataset.st] || 0) + n;
        recalcStats(); openModal('stats'); saveGame(true);
      });
      body.querySelector('#btn-reset-stats').onclick = () => { showResetConfirm = !showResetConfirm; openModal('stats'); };
      if (showResetConfirm) {
        const doReset = (withTech) => {
          if (!state.isAdmin) {
            if ((state.inv.mindwipe_tonic || 0) > 0) state.inv.mindwipe_tonic -= 1;
            else if (p.gold >= 1000 && (state.inv.crystal || 0) >= 5) { p.gold -= 1000; state.inv.crystal -= 5; }
            else { toast('Cần 1 Thuốc Tái Thiết (hoặc 1000G + 5 Pha Lê)!', 'bad'); return; }
          }
          p.stats = { hp: 0, sta: 0, atk: 0, tame: 0, spd: 0 };
          p.statPts = Math.max(0, (p.lv - 1) * 3);
          if (withTech) {
            const kept = (state.unlockedTech || []).filter(id => id.startsWith('tek_') || id === 'w_stone_tools' || id === 'a_cloth' || id === 'tm_blowpipe' || id === 'tl_campfire');
            state.unlockedTech = kept;
            p.techPts = Math.max(0, (p.lv - 1));
          }
          showResetConfirm = false;
          recalcStats(); saveGame(true); updateHUD();
          toast(withTech ? `🔄 Đã Tẩy Chỉ Số & Cây Học Thức! Hoàn trả ${p.statPts} điểm & ${p.techPts} Học Thức (giữ Bản Vẽ Boss).` : `🔄 Đã Tẩy Chỉ Số! Hoàn trả ${p.statPts} Điểm Tiềm Năng.`, 'good');
          openModal('stats');
        };
        body.querySelector('#rs-only').onclick = () => doReset(false);
        body.querySelector('#rs-both').onclick = () => doReset(true);
        body.querySelector('#rs-cancel').onclick = () => { showResetConfirm = false; openModal('stats'); };
      }
      body.querySelector('#go-hero').onclick = () => { showResetConfirm = false; openModal('heroes'); };
      body.querySelector('#go-tech').onclick = () => { showResetConfirm = false; openModal('tech'); };
    } else if (type === 'guide') {
      const spTotal = window.KNG.CREATURES ? (window.KNG.CREATURES.length + Object.keys(window.KNG.BOSSES || {}).length) : 67;
      const gTabs = [
        ['zones', '🌍 30 Khu & 8 Hang'],
        ['camp', '🏕️ Doanh Trại & Bàn'],
        ['creatures', '🦖 67 Loài & Thuần'],
        ['bosses', '👹 5 Boss & 3 Độ Khó'],
        ['economy', '💰 Chợ, SK & NV'],
        ['world', '⚙️ Thuộc Tính & Save'],
        ['controls', '🎮 Điều Khiển & HB']
      ];
      if (!gTabs.some(([k]) => k === activeGuideTab)) activeGuideTab = 'zones';
      const tabBar = `<div class="guide-tabs">` + gTabs.map(([k, lbl]) =>
        `<button type="button" class="pixel-btn guide-tab-btn ${activeGuideTab === k ? 'gold' : ''}" data-gtab="${k}">${lbl}</button>`
      ).join('') + `</div>`;
      const contentMap = {
        zones: `<div class="guide-sec-card"><h4>🌍 Thế Giới 30 Khu Vực (22 Mặt Đất + 8 Hang Động)</h4>
          • <b>Khu khởi đầu & Giao thoa (Lv.1–25):</b> Doanh Trại Thợ Săn (an toàn), Bìa Rừng Sương Sớm, Đồng Cỏ Ven Biển, Rừng Rậm Nguyên Sinh.<br>
          • <b>Trung cấp & Ven Biển (Lv.25–90):</b> Thung Lũng Hồ, Thảo Nguyên Gỗ Đỏ, Bãi Biển, Quần Đảo Nhiệt Đới, Bờ Biển San Hô, Thung Lũng Sông Cổ, Đầm Lầy Độc Chướng.<br>
          • <b>Cao cấp & Cực đoan (Lv.60–220):</b> Dãy Núi Đá, Sườn Núi Sương Giá, Đỉnh Tuyết, Hẻm Núi Tro Cháy, Núi Lửa Tro, Biển Cát Sa Mạc, Hẻm Núi Đá Đỏ, Đại Dương Sâu Thẳm, Phế Tích Thép, Đảo Bay Aether.<br>
          • <b>8 Hang Động:</b> Hang Rêu Cổ, Hang Độc, Hang Núi, Hang San Hô, Hang Băng, Hang Lõi Thép, Hang Tinh Thể Ngầm, Hang Biển Ngầm (chứa nhiều quặng hiếm, pha lê & Ấn Ký).<br>
          • <b>Di chuyển nhanh:</b> Chạm trực tiếp vào <b>Minimap</b> (ĐT) hoặc bấm <code>M</code> (PC) mở Bản Đồ Thế Giới Tương Tác. Kích hoạt các <b>Trụ Tín Hiệu (Waypoint)</b> để dịch chuyển 2 chiều miễn phí!</div>`,
        camp: `<div class="guide-sec-card"><h4>🏕️ Doanh Trại, Lò Nung &amp; Các Bàn Công Cụ</h4>
          • <b>14 công trình tách thoáng quanh Lửa Trại Chính:</b><br>
          &nbsp;&nbsp;– <b>Tây Bắc:</b> Lều Chỉ Huy (hồi máu &amp; buff EXP Nghỉ Ngơi), Đài Chuyển Chức (4 Tướng), Bàn Nâng Cấp Chỉ Số (+1→+15 an toàn không vỡ đồ).<br>
          &nbsp;&nbsp;– <b>Đông Bắc:</b> Rương Tổng (200→2.000 đồ, bảo quản lâu hỏng), Trạm Dịch Chuyển, Tháp Radar &amp; <b>Quầy Thương Nhân Vàng</b>.<br>
          &nbsp;&nbsp;– <b>Tây Nam:</b> Lò Ấp Sinh Học &amp; Trứng (tăng tốc ấp, Imprint, đột biến), Kho Đông Lạnh Cryo (chứa 15→60 thú, tự hồi HP &amp; nhận EXP).<br>
          &nbsp;&nbsp;– <b>Đông Nam:</b> Bàn Chế Tạo Thủ Công, <b>Lò Nung Nguyên Liệu</b> (chạy nền ngay cả khi đi săn!), Bàn Giả Kim &amp; Cối Chày, Xưởng Cơ Khí &amp; Aether.<br>
          • <b>Nâng cấp mượt Lv.1 → Lv.10:</b> Lv.2–3 chỉ cần nguyên liệu cơ bản (Gỗ, Đá, Sợi, Da, Thỏi Sắt); Lv.4–6 thêm Tinh Thể/Dung Nham/Than/Hợp Kim; Lv.7–10 mới cần Hắc Diện Thạch/Chip/Lõi/Cổ Vật Boss.<br>
          • <b>💡 Mẹo v2.5:</b> Chạm trực tiếp vào <b>bất kỳ icon/chip vật liệu nào</b> trong mọi menu để xem tên tiếng Việt, số đang có (Túi &amp; Rương) và nơi kiếm / cách nung chế!</div>`,
        creatures: `<div class="guide-sec-card"><h4>🦖 ${spTotal} Loài Sinh Vật, 5 Phương Thức Thuần Hóa &amp; Nhân Giống</h4>
          • <b>5 Phương thức thuần hóa đa dạng theo loài:</b><br>
          &nbsp;&nbsp;1. <b>🧺 Cho Ăn Hòa Bình</b> (Dodo, Hươu, Hải Ly, Rùa, Ếch, Kỳ Lân, Parasaur): Lại gần bấm <code>E</code> cho ăn trực tiếp — không cần bắn xỉu!<br>
          &nbsp;&nbsp;2. <b>🥚 Cướp Trứng Ấp Nở</b> (Fire/Crystal Drake, Wyvern, Deinonychus, Phoenix): Tìm <b>Ổ Trứng hoang dã</b> nhặt về Lò Ấp Sinh Học (rồng trong bán kính 480px sẽ nổi giận đuổi theo!).<br>
          &nbsp;&nbsp;3. <b>⚔️ Đánh Khuất Phục</b> (Griffin, Kirin, Cerberus, Roc): Kéo máu xuống <b>≤30%</b> → vào trạng thái <b>👑 Phục Tùng (25s)</b>, đàn thú tự ngừng đánh, lại gần bấm <code>E</code> cho ăn hoặc dùng Viên Nang.<br>
          &nbsp;&nbsp;4. <b>⚡ EMP &amp; Giải Mã</b> (Toàn bộ Thú Cơ Khí): Dùng đạn EMP làm tê liệt rồi bấm <code>E</code> giải mã bằng Bộ Giải Mã.<br>
          &nbsp;&nbsp;5. <b>💤 Bắn Xỉu Cho Ăn</b> (Các loài còn lại): Thời gian ngủ chuẩn theo cỡ thú (T1 ~110s, T2 ~180s, T3 ~260s, T4 ~320s). Mỗi bình <b>Thuốc Gây Mê</b> hồi <b>+80 + 14% Max Torpor</b> &amp; tạm dừng tụt Torpor 4s!<br>
          • <b>Nuôi Thú Non &amp; Đột Biến:</b> Nhận nuôi con non mồ côi hoặc ấp Trứng Đã Thụ Tinh tại Lò Ấp Sinh Học (bơm Tinh Chất Đột Biến), chăm sóc đạt <b>100% Độ Gắn Kết (Imprint)</b>.<br>
          • <b>Hệ thống Yên Cưỡi:</b> Yên Cạn, Yên Nước, Yên Bay, Yên Cổ Dài Siêu Thú, Yên Thần Thú Aether và Yên Quang Tử vạn năng.</div>`,
        bosses: `<div class="guide-sec-card"><h4>👹 5 Siêu Boss &amp; 3 Chế Độ Độ Khó</h4>
          • <b>5 Siêu Boss:</b> Arachne (Đầm Lầy), Wendigo (Đỉnh Tuyết), Ignis Rex (Núi Lửa), Leviathan (Đại Dương Sâu), Chronos Prime (Phế Tích Thép). Cần gom <b>6 Ấn Cổ Đại</b> (Mộc, Độc, Nham, Hải, Băng, Hỏa) &amp; <b>Cổ Vật Triệu Hồi Boss</b>.<br>
          • <b>🟢 Yếu (Gamma):</b> HP ×0.60, ATK ×0.70, cống phẩm giảm nhẹ → Thưởng Vàng cơ bản, vật phẩm <b>Hiếm</b> &amp; mở khóa <b>Công thức Bậc 1</b> (Bùa Bảo Hộ, Cryopod, Pin Plasma, Thuốc Thức Tỉnh...).<br>
          • <b>🟡 Trung Bình (Beta — Chuẩn):</b> Chỉ số chuẩn <b>165k–780k HP / 540–1,450 ATK</b> → Thưởng <b>Vàng ×2</b>, vật phẩm <b>Sử Thi</b> &amp; mở khóa <b>Công thức Bậc 2</b> (Giáp Boss 5 mảnh, Yên Thần Thú/Quang Tử, Chrono/Aether Rex).<br>
          • <b>🔴 Khó (Alpha):</b> HP ×1.65, ATK ×1.40, tần suất chiêu mạnh hơn → Thưởng <b>Vàng ×4</b>, vật phẩm <b>Truyền Thuyết (Vàng)</b>, mở khóa <b>toàn bộ vũ khí/Di Vật Boss tối thượng</b> &amp; huy hiệu 🔴👑 Alpha!</div>`,
        economy: `<div class="guide-sec-card"><h4>💰 Cửa Hàng Vàng, 8 Sự Kiện, Nhiệm Vụ &amp; Thành Tựu</h4>
          • <b>Quầy Thương Nhân Vàng:</b> Mở ngay trên HUD (nút 💰), Menu hoặc lại gần quầy mái bạt đỏ-vàng trong Doanh Trại. Gồm 2 tab <b>Mua (x1/x5/x10 + 6 Bản Vẽ)</b> &amp; <b>Bán (x1/x5/Bán hết)</b>. Giá bán luôn thấp hơn giá mua để giữ cân bằng (chặn bán đồ đang gắn trên Hotbar).<br>
          • <b>8 Sự Kiện Thế Giới xoay vòng:</b> Bão Nguyên Tố ⚡, Mưa Thiên Thạch ☄️, Đợt Tiếp Tế Khẩn Cấp 📦 (3 Hòm chất lượng cao), Huyết Nguyệt 🌕 (×2 EXP &amp; Vàng), Thủy Triều Bạc 🌊 (×2 tài nguyên biển/sông), Đàn Thú Alpha 👑, Mùa Sinh Sản 🐣 (thuần hóa ×1.6, ấp nhanh +35%), Hội Chợ Thương Nhân 🎪 (-20% giá mua, +15% giá bán).<br>
          • <b>6 Nhiệm Vụ Ngày + 2 Rương Mốc (3/6 &amp; 6/6):</b> Làm mới mỗi ngày theo cấp nhân vật, thưởng Vàng + EXP + Vật phẩm thiết thực.<br>
          • <b>25 Thành Tựu &amp; Danh Hiệu:</b> Bấm <b>Nhận Thưởng</b> trong bảng Thành Tựu để nhận Vàng, EXP, vật phẩm và đeo danh hiệu dưới tên nhân vật!</div>`,
        world: `<div class="guide-sec-card"><h4>⚙️ 4 Nhóm Thuộc Tính Thế Giới &amp; Sao Lưu Dữ Liệu</h4>
          • <b>4 nhóm tùy chỉnh riêng cho mỗi thế giới:</b><br>
          &nbsp;&nbsp;1. <i>Tiến trình &amp; Kinh tế:</i> Hệ số EXP, Thu hoạch, Hồi tài nguyên, Tốc độ Nung/Chế, Chất lượng Loot.<br>
          &nbsp;&nbsp;2. <i>Chiến đấu &amp; Sinh tồn:</i> Sát thương Người/Thú/Quái, Tốc độ Đói &amp; Thể lực, Sức nặng, Độ bền.<br>
          &nbsp;&nbsp;3. <i>Thuần hóa &amp; Nhân giống:</i> Tốc độ Thuần hóa, Ấp trứng, Trưởng thành, Giao phối, Đột biến, Giảm Torpor.<br>
          &nbsp;&nbsp;4. <i>Thế giới &amp; Quy tắc:</i> Mật độ thú, Tốc độ Ngày/Đêm, Độ bền thức ăn, Trần cấp quái (150–500), Giữ đồ khi chết, Thời tiết khắc nghiệt, Bật/Tắt Sự Kiện Thế Giới, Hồi sinh tức thì.<br>
          • <b>Sao lưu &amp; Quản trị:</b> Xuất/nhập file <code>.json</code> tại màn hình Chọn Thế Giới. Lệnh chat chủ phòng: <code>/admin</code>, <code>/op &lt;tên&gt;</code>, <code>/deop &lt;tên&gt;</code>, <code>/respawn 0|5|10</code>, <code>/help</code>.</div>`,
        controls: `<div class="guide-sec-card"><h4>🎮 Điều Khiển PC / Điện Thoại &amp; Khóa Hotbar</h4>
          • <b>📱 Điện Thoại:</b> Joystick trái di chuyển (kéo sát rìa để chạy nhanh) • Cụm nút phải (Đánh/Ném tụ lực, Kỹ năng tướng, Lướt né/ngồi rình, Tương tác/Cưỡi) • Chạm Minimap mở Bản Đồ • Chạm banner Sự Kiện để xem ngay • Chạm để chọn, chạm đúp để chuyển/mặc nhanh, nhấn giữ thú mở vòng lệnh.<br>
          • <b>💻 Phím tắt PC:</b> <code>WASD</code> Đi • <code>Shift</code> Chạy • <code>Trái/Z</code> Đánh • <code>Q</code> Kỹ năng Tướng • <code>E</code> Tương tác/Cưỡi • <code>R</code> Chiêu thú/Nạp đạn • <code>F</code> Bay • <code>C</code> Chỉ số/Lặn • <code>G</code> Quắp • <code>Space</code> Lướt • <code>I</code> Túi • <code>K</code> Chế tạo • <code>T</code> Học thức • <code>M</code> Bản đồ • <code>V</code> Còi thú • <code>J</code> Nhiệm vụ • <code>L</code> Bộ lạc • <code>H</code> Cẩm nang.<br>
          • <b>📌 Khóa Thanh Công Cụ (Hotbar):</b> Mọi vật phẩm đang gắn trên 10 ô Hotbar sẽ tự động được bảo vệ — <b>không thể bị đổ nhầm vào Rương/Trạm, không thể nạp nhầm vào Lò Nung và không thể bán nhầm ở Cửa Hàng Vàng</b>. Hãy tháo khỏi Hotbar trước khi chuyển hoặc bán!</div>`
      };
      title.textContent = '❓ Cẩm Nang Sinh Tồn & Hướng Dẫn (7 Mục)';
      body.innerHTML = `${tabBar}<div class="guide-tab-body">${contentMap[activeGuideTab] || contentMap.zones}</div>`;
      body.querySelectorAll('[data-gtab]').forEach(btn => btn.onclick = () => {
        activeGuideTab = btn.dataset.gtab;
        openModal('guide');
      });
    } else if (type === 'tech') {
      title.textContent = `🧠 Cây Học Thức — Điểm Học Thức: ${state.player.techPts} (Lv.${state.player.lv})`;
      const tabsHtml = window.KNG.TECH_TABS.map(tb =>
        `<button class="pixel-btn ${activeTechTab===tb.id?'gold':''}" data-ttab="${tb.id}">${tb.icon} ${tb.name}</button>`
      ).join('');
      const nodes = window.KNG.TECH_NODES.filter(n => n.tab === activeTechTab);
      const defBosses = Array.isArray(state.player.defeatedBosses) ? state.player.defeatedBosses : [];
      const chainHtml = nodes.map((n, idx) => {
        const done = state.unlockedTech.includes(n.id);
        if (n.bossReq) {
          const bossOk = defBosses.includes(n.bossReq) || done;
          const canUnlock = !done && bossOk;
          return `<div class="tech-node ${done ? 'unlocked' : bossOk ? 'avail' : 'locked'}">
            <div><span class="era-badge" style="background:rgba(255,215,94,0.22);color:#ffd75e">${n.era}</span></div>
            <div class="card-title" style="font-size:11px">${hdIcon(n.id, n.icon, 22)} ${n.name}</div>
            <div class="card-sub">${done ? '👑 Đã mở khóa từ Boss' : `🔒 Hạ ${n.bossName}`}</div>
            <button class="pixel-btn ${done?'green':canUnlock?'gold':''}" data-tnode="${n.id}" ${done||!canUnlock?'disabled':''}>${done?'✓ Vĩnh viễn':canUnlock?'Nhận Miễn Phí':'Chưa hạ Boss'}</button>
          </div>`;
        }
        const reqDone = !n.req || state.unlockedTech.includes(n.req);
        const lvOk = state.player.lv >= n.reqLv;
        const can = !done && reqDone && lvOk && state.player.techPts >= n.cost;
        const cls = done ? 'unlocked' : (reqDone && lvOk ? 'avail' : 'locked');
        return (idx > 0 ? '<span class="tech-arrow">➜</span>' : '') +
          `<div class="tech-node ${cls}">
            <div><span class="era-badge">${n.era}</span></div>
            <div class="card-title" style="font-size:11px">${hdIcon(n.id, n.icon, 22)} ${n.name}</div>
            <div class="card-sub">Yêu cầu: Lv.${n.reqLv} ${!reqDone?'• Học ô trước':''}</div>
            <button class="pixel-btn ${done?'green':can?'gold':''}" data-tnode="${n.id}" ${done||!can?'disabled':''}>${done?'✓ Đã học':`Học (${n.cost}đ)`}</button>
          </div>`;
      }).join('');
      body.innerHTML = `<div class="tech-tabs">${tabsHtml}</div><div class="tech-chain">${chainHtml}</div>`;
      body.querySelectorAll('[data-ttab]').forEach(b => b.onclick = () => { activeTechTab = b.dataset.ttab; openModal('tech'); });
      body.querySelectorAll('[data-tnode]').forEach(b => b.onclick = () => {
        const n = window.KNG.TECH_NODES.find(x => x.id === b.dataset.tnode);
        if (!n || state.unlockedTech.includes(n.id) || state.player.techPts < n.cost) return;
        state.player.techPts -= n.cost; state.unlockedTech.push(n.id);
        toast(`🧠 Đã học: ${n.name}!`, 'good'); saveGame(true); openModal('tech');
      });
    } else if (type === 'heroes') {
      title.textContent = '⚔️ Đài Chuyển Chức — 4 Tướng Huyền Thoại';
      const atCamp = state.zoneId === 'camp';
      const unl = state.unlockedHeroes || [state.player.heroId];
      body.innerHTML = `<p>${atCamp ? 'Chỉ 1 Tướng miễn phí ban đầu. Gom nguyên liệu hiếm để mở khóa 3 Tướng còn lại!' : '⚠️ Quay về Doanh Trại để mở khóa/đổi tướng!'}</p><div class="grid-cards">` +
        window.KNG.HEROES.map(h => {
          const isUnl = unl.includes(h.id);
          const costStr = Object.entries(h.unlockCost || {}).map(([k, v]) => `<span class="kng-mat-chip" data-item-tip="${k}">${hdIcon(k, (window.KNG.ITEMS[k]||{}).icon||'📦', 14)}${v}(${state.inv[k]||0})</span>`).join(' ');
          const canBuy = Object.entries(h.unlockCost || {}).every(([k, v]) => (state.inv[k]||0) >= v);
          return `<div class="card ${state.player.heroId===h.id?'active':''}">
            <div class="card-title">${h.icon} ${h.name}</div><div class="card-sub">${h.title}</div>
            <div style="font-size:10px"><b>Q:</b> ${h.skillName}<br>${h.skillDesc}</div>
            ${isUnl
              ? `<button class="pixel-btn gold" data-ph="${h.id}" ${!atCamp && state.player.heroId!==h.id?'disabled':''}>${state.player.heroId===h.id?'Đang dùng':'Chọn'}</button>`
              : `<div style="font-size:10px">${costStr}</div><button class="pixel-btn cyan" data-unh="${h.id}" ${!atCamp||!canBuy?'disabled':''}>Mở Khóa</button>`}
          </div>`;
        }).join('') + `</div>`;
      body.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { state.player.heroId = b.dataset.ph; recalcStats(); updateHUD(); openModal('heroes'); });
      body.querySelectorAll('[data-unh]').forEach(b => b.onclick = () => {
        const h = window.KNG.HEROES.find(x => x.id === b.dataset.unh);
        if (!h) return;
        Object.entries(h.unlockCost || {}).forEach(([k, v]) => state.inv[k] -= v);
        if (!state.unlockedHeroes) state.unlockedHeroes = [state.player.heroId];
        state.unlockedHeroes.push(h.id); state.player.heroId = h.id;
        recalcStats(); updateHUD(); saveGame(true); toast(`🎉 Đã mở khóa ${h.name}!`, 'good'); openModal('heroes');
      });
    } else if (type === 'teleporter') {
      const totalSurface = Object.values(window.KNG.ZONES).filter(z => !z.isCave).length;
      const totalCaves = Object.values(window.KNG.ZONES).filter(z => z.isCave).length;
      title.textContent = `🌀 Trạm Dịch Chuyển — ${totalSurface} Khu Vực & ${totalCaves} Hang Động`;
      body.innerHTML = `<div class="grid-cards">` + Object.values(window.KNG.ZONES).map(z =>
        `<div class="card"><div class="card-title">${z.isCave?'🕳':z.isSky?'☁️':'🗺'} ${z.name}</div><div class="card-sub">${z.width}x${z.height}px • Gợi ý Lv.${z.recommendedLv||1}</div>
        <button class="pixel-btn cyan" data-tpz="${z.id}">Dịch Chuyển</button></div>`).join('') + `</div>`;
      body.querySelectorAll('[data-tpz]').forEach(b => b.onclick = () => {
        closeModal();
        state.tpPassThroughTimer = 1.6;
        enterZone(b.dataset.tpz, undefined, undefined, { isTeleport: true });
      });
    } else if (type === 'camp') {
      title.textContent = '⛺ Nâng Cấp Công Trình Doanh Trại (Lv.1 → Lv.10)';
      const lvMap = state.campLevels || { tent: 1, forge: 1, workbench: 1, incubator: 1, vault: 1 };
      body.innerHTML = `<p class="card-sub">Dùng Gỗ, Đá, Sắt, Hợp Kim để nâng cấp trực tiếp các công trình có sẵn tại Doanh Trại!</p><div class="grid-cards">` +
        window.KNG.CAMP_BUILDINGS.map(cb => {
          const lv = lvMap[cb.id] || 1;
          const maxed = lv >= cb.maxLv;
          const cost = { wood: lv * 6, stone: lv * 5, iron_ore: lv >= 3 ? (lv - 2) * 3 : 0, alloy: lv >= 6 ? (lv - 5) * 2 : 0 };
          const costEntries = Object.entries(cost).filter(([, v]) => v > 0);
          const costStr = costEntries.map(([k, v]) => `<span class="kng-mat-chip" data-item-tip="${k}">${hdIcon(k, (window.KNG.ITEMS[k]||{}).icon||'📦', 14)}${v}(${state.inv[k]||0})</span>`).join(' ');
          const can = !maxed && costEntries.every(([k, v]) => (state.inv[k]||0) >= v);
          return `<div class="card ${maxed?'active':''}">
            <div class="card-title">${cb.icon} ${cb.name} <span class="badge gold">Lv.${lv}/${cb.maxLv}</span></div>
            <div class="card-sub">${cb.desc}</div>
            ${maxed ? '<span class="badge green">TỐI ĐA</span>' : `<div style="font-size:10px">${costStr}</div><button class="pixel-btn ${can?'gold':''}" data-upcb="${cb.id}" ${can?'':'disabled'}>Nâng lên Lv.${lv+1}</button>`}
          </div>`;
        }).join('') + `</div>`;
      body.querySelectorAll('[data-upcb]').forEach(b => b.onclick = () => {
        const id = b.dataset.upcb;
        const lv = (state.campLevels[id] || 1);
        const cost = { wood: lv * 6, stone: lv * 5, iron_ore: lv >= 3 ? (lv - 2) * 3 : 0, alloy: lv >= 6 ? (lv - 5) * 2 : 0 };
        Object.entries(cost).forEach(([k, v]) => { if (v > 0) state.inv[k] -= v; });
        state.campLevels[id] = lv + 1;
        toast(`🎉 Đã nâng cấp công trình lên Lv.${lv + 1}!`, 'good');
        saveGame(true); openModal('camp');
      });
    } else if (type === 'bio_hatchery') {
      const lv = (state.campLevels && state.campLevels.bio_hatchery) || 1;
      const spdPct = (lv - 1) * 15;
      const mutPct = window.KNG.ArkStatMutationV222 ? window.KNG.ArkStatMutationV222.getHatchMutationChancePct(state) : Math.round((2 + ((lv - 1) / 9) * 13) * 10) / 10;
      const serum = Math.max(0, Math.floor(Number(state.mutationSerumCharges) || 0));
      const now = Date.now();
      title.textContent = `🧬 Lò Ấp Trứng & Lai Tạo Sinh Học [Lv.${lv}/10]`;
      const eggList = state.incubating || [];
      const eggHtml = eggList.length
        ? `<div class="bh-egg-list">${eggList.map((eg, i) => {
            const sp = window.KNG.CREATURE_MAP[eg.creatureId];
            const remMs = Math.max(0, (eg.endsAt || 0) - now);
            const rem = Math.ceil(remMs / 1000);
            const totalMs = Math.max(1000, eg.totalMs || (eg.startedAt ? (eg.endsAt - eg.startedAt) : 60000));
            const pct = Math.max(0, Math.min(100, Math.round(((totalMs - remMs) / totalMs) * 100)));
            const elv = eg.eggLevel || (sp && sp.lvMin) || 1;
            return `<div class="bh-egg-card">
              <div class="bh-egg-info">
                <div class="bh-egg-title">🥚 <b>${sp ? sp.name : eg.creatureId} [Lv.${elv}]</b>${eg.mutated ? ' <span class="badge gold">✨Đột biến</span>' : ''}</div>
                <div class="bh-egg-prog"><div class="bh-egg-prog-fill" data-egg-bar="${i}" style="width:${pct}%"></div></div>
                <div class="bh-egg-rem ${rem <= 0 ? 'is-ready' : ''}" data-egg-rem="${i}">${rem > 0 ? `Còn ${rem}s (${pct}%)` : 'Sẵn sàng nở!'}</div>
              </div>
              <button type="button" class="pixel-btn green bh-hatch-btn" data-ht="${i}" ${rem > 0 ? 'disabled' : ''}>🐣 Nở Trứng Ngay</button>
            </div>`;
          }).join('')}</div>`
        : '<div class="bh-egg-list"><p class="card-sub" style="margin:6px 0">Chưa có trứng đang ấp. Trộm trứng ngoài tự nhiên hoặc cho 2 thú đi dạo gần nhau tại Doanh Trại!</p></div>';
      const invEggs = ['egg_small', 'egg_med', 'egg_large', 'egg_special'].reduce((sum, k) => sum + ((state.inv && state.inv[k]) || 0), 0);
      const eggHintHtml = invEggs > 0
        ? `<div class="bh-egg-hint">💡 Trứng thường trong túi dùng để nấu Kibble tại Lửa Trại; Trứng Đã Thụ Tinh (trộm từ tổ hoặc 2 thú giao phối) sẽ tự vào Lò Ấp này.</div>`
        : '';
      body.innerHTML = `<div class="bh-modal-wrap">
        <p class="bh-stats-summary">Tăng tốc ấp trứng: <b style="color:var(--green)">+${spdPct}%</b> • Tỉ lệ đột biến: <b style="color:#c78dff">${mutPct}%</b>${serum > 0 ? ` <span class="badge gold">Tinh chất: ${serum} trứng</span>` : ''} • Thưởng Imprint: <b>+${20 + Math.min(10, lv - 1)}%</b></p>
        ${eggHintHtml}
        ${eggHtml}
        <div class="form-row bh-actions-row">
          <button type="button" class="pixel-btn cyan" id="bh-serum">🧬 Bơm Tinh Chất Đột Biến (3 Pha Lê NT + 1 Lõi NL)</button>
          <button type="button" class="pixel-btn gold" id="bh-up">⛺ Nâng Cấp Lò Ấp</button>
        </div>
      </div>`;
      const sBtn = body.querySelector('#bh-serum');
      if (sBtn) sBtn.onclick = () => { if (window.KNG.ArkStatMutationV222) window.KNG.ArkStatMutationV222.injectMutationSerum(state, { toast, saveGame, openModal }); };
      body.querySelector('#bh-up').onclick = () => openModal('camp');
      body.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => {
        const idx = Number(b.dataset.ht);
        if (hatchIncubatingEgg(idx)) openModal('bio_hatchery');
      });
    } else if (type === 'cryo_depot') {
      const lv = (state.campLevels && state.campLevels.cryo_depot) || 1;
      const cap = 10 + lv * 5;
      const pods = state.inv.cryopod || 0;
      title.textContent = `❄️ Kho Đông Lạnh Cryo [Lv.${lv}/10] — Cryopod: ${pods}`;
      body.innerHTML = `<p>Sức chứa thú dự phòng: <b>${state.pets.length}/${cap}</b> • Đội hình ra trận: <b style="color:var(--cyan)">${countDeployedPets()}/${MAX_DEPLOYED_PETS}</b> • Mang thú gọn nhẹ trong Balo!</p>
        <div class="form-row"><button class="pixel-btn cyan" id="cryo-buy">❄️ Chế 1 Cryopod (<span data-item-tip="alloy">6 Hợp Kim</span> + <span data-item-tip="ice_crystal">6 TT Băng</span> + <span data-item-tip="crystal">4 Pha Lê</span> + <span data-item-tip="energy_core">1 Lõi NL</span>)</button><button class="pixel-btn gold" id="cryo-up">⛺ Nâng Cấp Kho</button></div>
        <div class="grid-cards" style="margin-top:8px">` +
        state.pets.map(pt => `<div class="card"><div class="card-title">[Lv.${pt.lv}] ${pt.name}</div><div class="card-sub">${pt.zoneId ? 'Ngoài bãi: ' + pt.zoneId : '❄️ Trong Viên Nang'}</div><button class="pixel-btn ${pt.zoneId ? 'danger' : 'green'}" data-cryop="${pt.uid}">${pt.zoneId ? 'Thu Đông Lạnh' : 'Thả Ra Cạnh Chủ'}</button></div>`).join('') + `</div>`;
      body.querySelector('#cryo-buy').onclick = () => {
        if ((state.inv.alloy || 0) >= 6 && (state.inv.ice_crystal || 0) >= 6 && (state.inv.crystal || 0) >= 4 && (state.inv.energy_core || 0) >= 1) {
          state.inv.alloy -= 6; if (state.inv.alloy <= 0) delete state.inv.alloy;
          state.inv.ice_crystal -= 6; if (state.inv.ice_crystal <= 0) delete state.inv.ice_crystal;
          state.inv.crystal -= 4; if (state.inv.crystal <= 0) delete state.inv.crystal;
          state.inv.energy_core -= 1; if (state.inv.energy_core <= 0) delete state.inv.energy_core;
          addItem('cryopod', 1);
          toast('❄️ Đã chế tạo 1 Viên Nang Đông Lạnh Cryopod!', 'good'); saveGame(true); openModal('cryo_depot');
        } else toast('Thiếu nguyên liệu (6 Hợp Kim, 6 Tinh Thể Băng, 4 Pha Lê, 1 Lõi NL)!', 'bad');
      };
      body.querySelector('#cryo-up').onclick = () => openModal('camp');
      body.querySelectorAll('[data-cryop]').forEach(b => b.onclick = () => {
        const pt = state.pets.find(x => x.uid === b.dataset.cryop); if (!pt) return;
        if (pt.zoneId) { pt.zoneId = null; pt.statusEffects = {}; if (state.activePet && state.activePet.uid === pt.uid) { state.activePet = null; state.mounted = false; state.flying = false; } toast(`❄️ Đã cất ${pt.name} vào Cryopod!`, 'info'); }
        else {
          const dep = deployPetSafely(pt, state.player.x, state.player.y);
          if (!dep.ok) { toast(dep.msg, 'bad'); return; }
          toast(`🐾 Đã thả ${pt.name} ra vị trí thoáng bên cạnh!`, 'good');
        }
        saveGame(true); openModal('cryo_depot');
      });
    } else if (type === 'cryopod_deploy') {
      const frozen = (state.pets || []).filter(pt => pt && pt.zoneId === null && pt.hp > 0);
      title.textContent = `❄️ Thả Thú Từ Viên Nang Cryopod (${frozen.length})`;
      body.innerHTML = frozen.length
        ? `<p>Chọn thú đang Đông Lạnh để thả ra vị trí thoáng cạnh bạn (tự hoàn lại 1 Cryopod rỗng nếu thú được thu bằng Viên Nang):</p>
           <div class="grid-cards" style="margin-top:8px">` +
           frozen.map(pt => `<div class="card"><div class="card-title">[Lv.${pt.lv}] ${escHtml(pt.name)}</div><div class="card-sub">HP ${Math.round(pt.hp)}/${pt.maxHp} • ${pt.habitat.toUpperCase()}</div><button type="button" class="pixel-btn green" data-cpdep="${pt.uid}">🐾 Thả Tại Đây</button></div>`).join('') + `</div>`
        : '<p>Không có thú nào đang trong Đông Lạnh.</p>';
      body.querySelectorAll('[data-cpdep]').forEach(b => b.onclick = () => {
        const pt = (state.pets || []).find(x => x.uid === b.dataset.cpdep); if (!pt) return;
        const dep = deployPetSafely(pt, state.player.x, state.player.y);
        if (!dep.ok) { toast(dep.msg, 'bad'); return; }
        state.activePet = pt; state.mounted = false; state.flying = false;
        toast(`🐾 Đã thả ${pt.name} ra tại vị trí an toàn!`, 'good');
        saveGame(true); updateHUD(); closeModal();
      });
    } else if (type === 'mecha_foundry') {
      const lv = (state.campLevels && state.campLevels.mecha_foundry) || 1;
      const spdMult = getCraftSpeedFactor('mecha_foundry');
      const stInv = getStationInv('mecha_foundry');
      const mechaPets = state.pets.filter(pt => pt.mecha);
      const pMaxMf = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
      const pCurMf = window.KNG.Taming.getInvWeight(state.inv);
      const isPortMf = window.innerHeight > window.innerWidth;
      const qList = (state.craftQueue || []).filter(j => j.stationId === 'mecha_foundry');
      title.textContent = `⚡ Xưởng Cơ Khí & Aether [Lv.${lv}/10] — Tốc độ x${spdMult.toFixed(2)}`;
      const queueHtml = `<div class="craft-queue-box">
        <div style="font-size:10px;font-weight:800;color:var(--cyan);margin-bottom:3px">⏱ HÀNG ĐỢI XƯỞNG (${qList.length})${state.gmInstantCraft?' • ⚡ GM 0.1s':''}</div>
        ${qList.length ? qList.map((j, qi) => {
          const rec = window.KNG.RECIPES[j.recipeIdx] || {};
          const rName = rec.out ? ((window.KNG.ITEMS[rec.out]||{}).name||rec.out) : rec.outWeapon ? ((window.KNG.WEAPONS.find(x=>x.id===rec.outWeapon)||{}).name||rec.outWeapon) : rec.outArmor ? ((window.KNG.ARMORS.find(x=>x.id===rec.outArmor)||{}).name||rec.outArmor) : (rec.outPet||'Món');
          const pct = Math.min(100, Math.round((j.prog / Math.max(0.1, j.unitTime)) * 100));
          return `<div class="craft-job-row"><span><b>${rName}</b> ${qi===0?`<span id="cj-prog-txt">${j.done}/${j.qty} (${Math.max(0,j.unitTime-j.prog).toFixed(1)}s)</span>`:`(${j.done}/${j.qty})`}</span><button class="pixel-btn danger" style="font-size:9px;padding:1px 5px" data-cjcancel="${j.id}">✕</button>${qi===0?`<div class="craft-prog-bar"><div id="cj-prog-fill" style="width:${pct}%"></div></div>`:''}</div>`;
        }).join('') : '<small>Chưa có lệnh chế tạo cơ khí nào.</small>'}
      </div>`;
      body.innerHTML = `<div class="ark-split-grid ark-v151">
        ${_v151 ? _v151.renderArkLeftPane({ state, leftTab: arkLeftTab, filter: arkFilter, search: arkSearch, sortMode: arkSortMode, selectedToken: arkSelectedToken, selectedRecipeIdx: arkSelectedRecipeIdx, pCurW: pCurMf, pMaxW: pMaxMf, isPortrait: isPortMf, hasTarget: true, stationId: 'mecha_foundry', stationFilter: 'mecha_foundry', spdMult, getAvailMat }) : renderPlayerInvPane('')}
        ${_v151 ? _v151.renderArkCenterHeroPane(state, petCenterTab, state.activePet) : ''}
        <div class="ark-col" data-drop-zone="target" data-station-id="mecha_foundry">
          <div class="ark-col-head"><span>⚡ XƯỞNG CƠ KHÍ &amp; AETHER</span><button class="ark-sort-btn" data-ark-sort="target">⇅</button></div>
          <p style="font-size:10.5px;margin:2px 0 5px">Chuyên súng, đạn, giáp công nghệ cao, Cryopod, Yên Thần Thoại &amp; sửa chữa Thú Cơ Khí!</p>
          <div class="form-row" style="margin-bottom:4px">
            <button class="pixel-btn green" id="mf-repair">🔧 Sửa Full ${mechaPets.length} Thú Cơ Khí</button>
            <button class="pixel-btn gold" id="mf-repair-gear">🔧 Sửa Tất Cả Đồ</button>
            <button class="pixel-btn cyan" id="mf-tek">👑 Bản Vẽ Boss</button>
            <button class="pixel-btn" id="mf-up">⛺ Nâng Cấp</button>
          </div>
          ${queueHtml}
          <div class="ark-btn-row"><button class="ark-deposit-mat-btn" id="st-dep-mats">📥 Đổ NL</button><button class="pixel-btn cyan" id="st-take-all">« Lấy Hết</button></div>
          <div class="ark-item-grid">${renderInvCells(stInv, 'target', 'data-stget')}</div>
        </div>
      </div>`;
      if (_v151) bindArkV151Common(body, () => openModal('mecha_foundry', 'keep_tab'), { getTargetInvFn: () => stInv, stationId: 'mecha_foundry', stationFilter: 'mecha_foundry' });
      else bindPlayerInvPane(body, () => openModal('mecha_foundry'), () => stInv, null);
      body.querySelector('#mf-repair').onclick = () => {
        mechaPets.forEach(pt => { pt.hp = pt.maxHp; pt.sta = pt.maxSta || 200; });
        toast(mechaPets.length ? `⚡ Đã sửa chữa & nạp đầy năng lượng cho ${mechaPets.length} Thú Cơ Khí!` : 'Chưa có Thú Cơ Khí nào.', mechaPets.length ? 'good' : 'info');
        saveGame(true);
      };
      const mfRepGear = body.querySelector('#mf-repair-gear');
      if (mfRepGear) mfRepGear.onclick = () => {
        if (window.KNG.ArkDurabilityV226) window.KNG.ArkDurabilityV226.repairAllBroken(state, { context: 'mecha_foundry', toast, recalcStats, saveGame, updateHUD });
      };
      body.querySelector('#mf-tek').onclick = () => { activeTechTab = 'boss_tek'; openModal('tech'); };
      body.querySelector('#mf-up').onclick = () => openModal('camp');
      body.querySelectorAll('[data-cjcancel]').forEach(b => b.onclick = () => { cancelCraftJob(b.dataset.cjcancel); openModal('mecha_foundry', 'keep_tab'); });
      body.querySelectorAll('[data-stget]').forEach(b => b.onclick = () => { window.KNG.Taming.transferItem(stInv, state.inv, b.dataset.stget, arkTransferMult, null); saveGame(true); openModal('mecha_foundry', 'keep_tab'); });
      body.querySelector('#st-take-all').onclick = () => { Object.keys(stInv).forEach(k => window.KNG.Taming.transferItem(stInv, state.inv, k, 'all', null)); saveGame(true); openModal('mecha_foundry', 'keep_tab'); };
      const mfDep = body.querySelector('#st-dep-mats');
      if (mfDep) mfDep.onclick = () => {
        let moved = 0, skippedPinned = 0;
        Object.keys(state.inv).forEach(k => {
          if (getItemCat(k) === 'mat' && (state.inv[k] || 0) > 0) {
            if (isPinnedOnHotbar(k, 'item')) { skippedPinned++; return; }
            moved += window.KNG.Taming.transferItem(state.inv, stInv, k, 'all', null).moved;
          }
        });
        const pinNote = skippedPinned > 0 ? ` (Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ)` : '';
        if (moved > 0) toast(`📥 Đã đổ ${moved} nguyên liệu vào Kho Xưởng!${pinNote}`, 'good');
        else if (skippedPinned > 0) toast(`📌 Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ.`, 'info');
        else toast('Không còn nguyên liệu trong túi.', 'info');
        saveGame(true); openModal('mecha_foundry', 'keep_tab');
      };
    } else if (type === 'smelter') {
      const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
      const spdMult = getSmelterSpeedFactor();
      const fieldBuild = (extra && typeof extra === 'object' && extra.fieldBuild) ? extra.fieldBuild : null;
      const fuels = window.KNG.SMELTER_FUELS || {};
      const recipes = window.KNG.SMELTER_RECIPES || [];
      const fSec = Number(state.smelterFuelSec) || 0;
      const fMax = Math.max(1, Number(state.smelterFuelMax) || 1);
      const fPct = Math.min(100, Math.round((fSec / fMax) * 100));
      const fInv = state.smelterFuelInv || {};
      const outMap = state.smelterOutput || {};
      const qList = state.smeltQueue || [];
      const totalOut = Object.values(outMap).reduce((s, q) => s + (Number(q) || 0), 0);
      const isGasBurnNow = (Number(state.smelterFuelSec) || 0) > 0 && state.smelterFuelType === 'gasoline';
      const displaySpdMult = spdMult * (isGasBurnNow ? 1.25 : 1.0);
      title.textContent = `${fieldBuild ? '🔥 Lò Nung Dã Chiến' : `🔥 Lò Nung Nguyên Liệu [Lv.${forgeLv}/10]`} — Tốc độ x${displaySpdMult.toFixed(2)}${isGasBurnNow ? ' (⚡ Xăng +25%)' : ''}`;
      const fuelRows = Object.entries(fuels).map(([fid, sec]) => {
        const it = window.KNG.ITEMS[fid] || { name: fid, icon: '🪵' };
        const inBag = state.inv[fid] || 0;
        const inFurn = fInv[fid] || 0;
        const isPin = isPinnedOnHotbar(fid, 'item');
        const pinTitle = isPin ? ' title="Đang gắn trên Thanh Công Cụ — hãy tháo khỏi Thanh Công Cụ trước khi chuyển!"' : '';
        const gasTag = fid === 'gasoline' ? ' • ⚡+25% tốc độ' : '';
        return `<div class="stat-row smelter-recipe-row">
          <span class="kng-mat-chip" data-item-tip="${fid}" title="Chạm xem thông tin nhiên liệu">${hdIcon(fid, it.icon, 18)} <b>${it.name}</b>${isPin ? ' <span title="Đang gắn trên Thanh Công Cụ">📌</span>' : ''} <small>(${sec}s${gasTag} • Túi: ${inBag} • Lò: ${inFurn})</small></span>
          <span class="cf-cook-btns">
            <button type="button" class="pixel-btn gold${isPin ? ' v194-btn-pinned' : ''}" data-smfuel="${fid}:1"${pinTitle} ${inBag < 1 ? 'disabled' : ''}>+1</button>
            <button type="button" class="pixel-btn gold${isPin ? ' v194-btn-pinned' : ''}" data-smfuel="${fid}:5"${pinTitle} ${inBag < 5 ? 'disabled' : ''}>+5</button>
            <button type="button" class="pixel-btn cyan${isPin ? ' v194-btn-pinned' : ''}" data-smfuel="${fid}:all"${pinTitle} ${inBag < 1 ? 'disabled' : ''}>Tất cả</button>
          </span>
        </div>`;
      }).join('');
      const recRows = recipes.map(rec => {
        const outIt = window.KNG.ITEMS[rec.out] || { name: rec.out, icon: '📦' };
        const inEntries = Object.entries(rec.in || {});
        const maxCan = Math.min(...inEntries.map(([k, v]) => Math.floor((state.inv[k] || 0) / Math.max(1, v))));
        const inStr = inEntries.map(([k, v]) => {
          const kit = window.KNG.ITEMS[k] || { name: k, icon: '📦' };
          const have = state.inv[k] || 0;
          return `<span class="kng-mat-chip ${have < v ? 'ing-miss' : 'ing-ok'}" data-item-tip="${k}" title="Chạm xem nguồn kiếm">${hdIcon(k, kit.icon, 14)} ${have}/${v}</span>`;
        }).join(' ');
        const unitT = state.gmInstantCraft ? 0.1 : Math.max(0.4, (rec.time || 4.0) / spdMult);
        return `<div class="stat-row smelter-recipe-row">
          <div>
            <div><span class="kng-mat-chip" data-item-tip="${rec.out}" title="Chạm xem thông tin thành phẩm">${hdIcon(rec.out, outIt.icon, 20)} <b>${rec.name} ×${rec.outQty || 1}</b></span> <small>• ⏱ ${unitT.toFixed(1)}s</small></div>
            <div style="font-size:10.5px;margin-top:2px;display:flex;flex-wrap:wrap;gap:4px">${inStr}</div>
          </div>
          <span class="cf-cook-btns">
            <button type="button" class="pixel-btn gold" data-smgo="${rec.id}:1" ${maxCan < 1 ? 'disabled' : ''}>×1</button>
            <button type="button" class="pixel-btn cyan" data-smgo="${rec.id}:5" ${maxCan < 5 ? 'disabled' : ''}>×5</button>
            <button type="button" class="pixel-btn green" data-smgo="${rec.id}:max" ${maxCan < 1 ? 'disabled' : ''}>Tối đa</button>
          </span>
        </div>`;
      }).join('');
      const qHtml = qList.length ? qList.map((j, qi) => {
        const rec = recipes.find(x => x.id === j.recipeId) || { name: j.recipeId };
        const pct = Math.min(100, Math.round((j.prog / Math.max(0.1, j.unitTime)) * 100));
        return `<div class="craft-job-row"><span><b>${rec.name}</b> ${qi === 0 ? `<span id="smelt-prog-txt">${j.done}/${j.qty} (${Math.max(0, j.unitTime - j.prog).toFixed(1)}s)</span>` : `(${j.done}/${j.qty})`}</span><button type="button" class="pixel-btn danger" style="font-size:9px;padding:1px 5px" data-smcancel="${j.id}">✕</button>${qi === 0 ? `<div class="craft-prog-bar"><div id="smelt-prog-fill" style="width:${pct}%"></div></div>` : ''}</div>`;
      }).join('') : '<small>Chưa có mẻ nung nào. Lò chạy nền ngay cả khi bạn rời Doanh Trại đi săn!</small>';
      const outEntries = Object.entries(outMap).filter(([, q]) => q > 0);
      const outHtml = outEntries.length
        ? `<div class="smelter-output-grid">${outEntries.map(([k, q]) => {
            const it = window.KNG.ITEMS[k] || { name: k, icon: '📦' };
            return `<button type="button" class="smelter-output-chip" data-smcollect="${k}">${hdIcon(k, it.icon, 20)} <b>${it.name}</b> ×${q}</button>`;
          }).join('')}</div>`
        : '<small>Chưa có thành phẩm chờ thu hoạch.</small>';
      body.innerHTML = `<div class="smelter-grid">
        <div class="smelter-card">
          <div class="ark-col-head"><span>🔥 NHIÊN LIỆU &amp; HÀNG ĐỢI NUNG</span><button type="button" class="pixel-btn gold" id="smelt-quick-fuel">⚡ Nạp Nhanh</button></div>
          <div class="smelter-fuel-bar"><div id="smelt-fuel-fill" class="smelter-fuel-fill" style="width:${fPct}%"></div><span id="smelt-fuel-txt">${fSec > 0 ? `🔥 Đang cháy${state.smelterFuelType === 'gasoline' ? ' Xăng (⚡+25%)' : ''}: ${fSec.toFixed(1)}s` : '💨 Tắt lửa (cần nhiên liệu)'}</span></div>
          <div class="smelter-list">${fuelRows}</div>
          <div class="craft-queue-box" style="margin-top:8px">
            <div style="font-size:10.5px;font-weight:800;color:var(--gold);margin-bottom:4px">⏱ ĐANG NUNG (${qList.length})${state.gmInstantCraft ? ' • ⚡ GM 0.1s' : ''}</div>
            ${qHtml}
          </div>
          <div class="craft-queue-box" style="margin-top:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <span style="font-size:10.5px;font-weight:800;color:var(--green)">🎁 THÀNH PHẨM (${totalOut})</span>
              <button type="button" class="pixel-btn green" id="smelt-collect-all" ${totalOut <= 0 ? 'disabled' : ''}>Thu Hoạch Tất Cả</button>
            </div>
            ${outHtml}
          </div>
          <div class="form-row" style="margin-top:8px">
            <button type="button" class="pixel-btn gold" id="smelt-up">⛺ Nâng Cấp Lò Nung</button>
            ${fieldBuild ? '<button type="button" class="pixel-btn danger" id="smelt-dismantle">🔨 Thu Hồi Lò Dã Chiến</button>' : ''}
          </div>
        </div>
        <div class="smelter-card">
          <div class="ark-col-head"><span>⛏️ CÔNG THỨC NUNG NGUYÊN LIỆU</span></div>
          <div class="smelter-list">${recRows}</div>
        </div>
      </div>`;
      body.querySelectorAll('[data-smfuel]').forEach(b => b.onclick = () => {
        const [fid, q] = b.dataset.smfuel.split(':');
        loadSmelterFuel(fid, q === 'all' ? 'all' : Number(q));
        openModal('smelter', extra);
      });
      const qfBtn = body.querySelector('#smelt-quick-fuel');
      if (qfBtn) qfBtn.onclick = () => { quickLoadSmelterFuel(); openModal('smelter', extra); };
      body.querySelectorAll('[data-smgo]').forEach(b => b.onclick = () => {
        const [rid, q] = b.dataset.smgo.split(':');
        enqueueSmelt(rid, q === 'max' ? 'max' : Number(q));
        openModal('smelter', extra);
      });
      body.querySelectorAll('[data-smcancel]').forEach(b => b.onclick = () => {
        cancelSmeltJob(b.dataset.smcancel);
        openModal('smelter', extra);
      });
      body.querySelectorAll('[data-smcollect]').forEach(b => b.onclick = () => {
        collectSmelterOutput(b.dataset.smcollect);
        openModal('smelter', extra);
      });
      const caBtn = body.querySelector('#smelt-collect-all');
      if (caBtn) caBtn.onclick = () => { collectSmelterOutput('all'); openModal('smelter', extra); };
      const upBtn = body.querySelector('#smelt-up');
      if (upBtn) upBtn.onclick = () => openModal('camp');
      const dmBtn = body.querySelector('#smelt-dismantle');
      if (dmBtn && fieldBuild && window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.dismantleBuild) {
        dmBtn.onclick = () => { window.KNG.ArkSurvivalV220.dismantleBuild(fieldBuild, state, { addItem, saveGame, toast, updateHUD }); closeModal(); };
      }
    } else if (type === 'beacon_tower') {
      const lv = (state.campLevels && state.campLevels.beacon_tower) || 1;
      const wpMap = state.activatedWaypoints || {};
      const rares = (state.entities || []).filter(e => !e.dead && (e.lv >= 280 || e.element || e.isElite || e.isBoss));
      title.textContent = `🗼 Tháp Radar & Dịch Chuyển [Lv.${lv}/10]`;
      const wpCards = `<div class="card"><div class="card-title">⛺ Doanh Trại Thợ Săn</div><button class="pixel-btn gold" data-wptp="camp">Về Doanh Trại</button></div>` +
        Object.values(window.KNG.ZONES).filter(z => !z.isCave && z.id !== 'camp').map(z => {
          const wpSt = (z.structures || []).find(s => s.type === 'waypoint');
          const lit = wpSt && wpMap[wpSt.wpId];
          return `<div class="card ${lit ? 'active' : ''}"><div class="card-title">${lit ? '🗼' : '🔒'} ${z.name}</div><div class="card-sub">${lit ? 'Đã kích hoạt tín hiệu' : 'Chưa kích hoạt tại khu vực'}</div><button class="pixel-btn ${lit ? 'cyan' : ''}" data-wptp="${z.id}" ${lit ? '' : 'disabled'}>${lit ? 'Dịch Chuyển' : 'Chưa mở'}</button></div>`;
        }).join('');
      const radarHtml = rares.length
        ? rares.slice(0, 8).map(e => `<div class="stat-row"><span>${e.isBoss ? '👑' : e.isElite ? '★' : '⚡'} [Lv.${e.lv}] ${e.name}</span><small>(${Math.round(e.x)}, ${Math.round(e.y)})</small></div>`).join('')
        : '<small>Không phát hiện thú Lv.280+ / Tinh Anh / Nguyên Tố trong khu này.</small>';
      body.innerHTML = `<h4 style="margin:4px 0">📡 Quét Radar Khu Hiện Tại (${rares.length} mục tiêu quý)</h4>${radarHtml}<h4 style="margin:10px 0 4px">🌀 Dịch Chuyển 2 Chiều (Trụ Tín Hiệu Đã Mở)</h4><div class="grid-cards">${wpCards}</div>`;
      body.querySelectorAll('[data-wptp]').forEach(b => b.onclick = () => {
        teleportToZoneSafe(b.dataset.wptp);
      });
    } else if (type === 'worldmap') {
      const wpMap = state.activatedWaypoints || {};
      const allZones = Object.values(window.KNG.ZONES);
      const surfCount = allZones.filter(z => !z.isCave).length;
      const caveCount = allZones.filter(z => z.isCave).length;
      title.textContent = `🗺 Bản Đồ Thế Giới Tương Tác (${surfCount} Khu & ${caveCount} Hang)`;
      body.innerHTML = `<div class="wm-layout">
        <div class="wm-map-pane">
          <canvas id="interactive-worldmap-canvas" width="560" height="340"></canvas>
          <div class="wm-legend">
            <span>📍 Bạn</span>
            <span><i style="background:#ff9a36"></i>Trại</span>
            <span><i style="background:#2dd4bf"></i>Giao thoa</span>
            <span><i style="background:#5be068"></i>Rừng/Đất</span>
            <span><i style="background:#29a3d9"></i>Biển</span>
            <span><i style="background:#cbe8ff"></i>Tuyết</span>
            <span><i style="background:#ff5e3a"></i>Núi lửa</span>
            <span><i style="background:#8ea0b8"></i>Tàn tích</span>
            <span><i style="background:#7ef2ff"></i>Đảo bay</span>
            <span><i style="background:#b86bff"></i>Hang</span>
          </div>
        </div>
        <div class="wm-info-pane" id="wm-info-pane"></div>
      </div>`;

      const mapCv = body.querySelector('#interactive-worldmap-canvas');
      const infoPane = body.querySelector('#wm-info-pane');
      let selectedZId = state.zoneId || 'camp';

      const renderDirBtn = (arrow, label, tid) => {
        const tz = tid && window.KNG.ZONES[tid];
        if (!tz) {
          return `<div class="wm-dir-card is-empty"><span>${arrow} ${label}</span><b>Biên giới</b></div>`;
        }
        return `<button type="button" class="wm-dir-card wm-dir-btn" data-wm-pick="${tz.id}"><span>${arrow} ${label}</span><b>${escHtml(tz.name)}</b></button>`;
      };

      const selectWorldMapZone = (zId) => {
        const z = window.KNG.ZONES[zId];
        if (!z) return;
        selectedZId = zId;
        if (window.KNG.Render && window.KNG.Render.renderWorldMap) {
          window.KNG.Render.renderWorldMap(mapCv, state, { selectedZoneId: zId, interactive: true });
        }
        const isHere = zId === state.zoneId;
        const wpSt = (z.structures || []).find(s => s.type === 'waypoint');
        const wpLit = !!(wpSt && wpMap[wpSt.wpId]);
        const canTp = z.id === 'camp' || wpLit;
        const lvTxt = z.safeZone ? 'Khu an toàn' : `Lv.${z.wildLvMin || 1}–${z.wildLvMax || 30} (Gợi ý Lv.${z.recommendedLv || 1})`;
        const envTags = [];
        if (z.isTransition) envTags.push('Giao thoa');
        if (z.isCave) envTags.push('Hang động');
        if (z.isOcean) envTags.push('Đại dương');
        if (z.isSky) envTags.push('Đảo bay');
        if (z.isLava) envTags.push('Dung nham');
        const nb = z.neighbors || {};
        const caveLinks = (z.portals || []).filter(pt => window.KNG.ZONES[pt.target]);
        const wpBadge = z.id === 'camp'
          ? '<span class="wm-badge is-ok">⛺ Trại chính</span>'
          : (wpLit ? '<span class="wm-badge is-ok">🗼 Đã mở Trụ Tín Hiệu</span>' : '<span class="wm-badge is-lock">🔒 Chưa mở Trụ</span>');
        const resHint = (z.subBiomes && z.subBiomes.length) ? z.subBiomes.join(' • ') : `${z.width}×${z.height}px`;

        const TERRAIN_STYLE_VI = {
          camp: 'Doanh trại', valley: 'Thung lũng rừng', forest: 'Rừng rậm',
          forest_glade: 'Bìa rừng', coastal_meadow: 'Đồng cỏ ven biển', lake: 'Hồ nước ngọt',
          swamp: 'Đầm lầy', canyon: 'Thảo nguyên đá đỏ', charred_canyon: 'Hẻm núi tro cháy',
          mountain: 'Núi đá', frost_foothills: 'Sườn núi sương giá', beach: 'Bờ biển',
          coral_coast: 'Bờ biển san hô', river: 'Thung lũng sông cổ', abyssal_ocean: 'Đại dương sâu thẳm',
          desert: 'Biển cát sa mạc', red_canyon: 'Hẻm núi đá đỏ',
          archipelago: 'Quần đảo nhiệt đới', ocean: 'Biển sâu', snow: 'Núi tuyết',
          volcano: 'Núi lửa', ruins: 'Tàn tích thép', sky: 'Đảo bay',
          cave: 'Hang động', cave_crystal: 'Hang tinh thể ngầm', cave_abyss: 'Hang biển ngầm'
        };
        const terrainVi = TERRAIN_STYLE_VI[z.terrainStyle] || 'Đất liền';
        infoPane.innerHTML = `
          ${(state.worldEvent && state.worldEvent.endsAt > state.time) ? `<div class="wm-event-banner" style="border-color:${state.worldEvent.color || '#facc15'}">
            <div><b>${escHtml(state.worldEvent.name)}</b> <small>(${Math.max(0, Math.ceil(state.worldEvent.endsAt - state.time))}s)</small></div>
            <div style="font-size:9.5px;color:#dbeafe">${escHtml(state.worldEvent.desc || '')}</div>
            ${state.worldEvent.zoneId && state.worldEvent.zoneId !== z.id && window.KNG.ZONES[state.worldEvent.zoneId] ? `<button type="button" class="pixel-btn gold" style="margin-top:4px;font-size:9.5px;padding:2px 6px" data-wm-pick="${state.worldEvent.zoneId}">📍 Xem khu sự kiện: ${escHtml(window.KNG.ZONES[state.worldEvent.zoneId].name)}</button>` : ''}
          </div>` : ''}
          <div class="wm-info-head">
            <div>
              <div class="wm-zname">${escHtml(z.name)} <span class="wm-zcode">${escHtml(z.code)}</span></div>
              ${isHere ? '<div class="wm-here-pill">📍 Bạn đang ở đây</div>' : ''}
            </div>
          </div>
          <div class="wm-meta">
            <div><b>Cấp quái:</b> ${lvTxt}</div>
            <div><b>Địa hình:</b> ${envTags.length ? envTags.join(', ') + ' • ' + terrainVi : terrainVi} • ${resHint}</div>
            <div><b>Tín hiệu:</b> ${wpBadge}</div>
            ${(() => {
              const zp = (state.pets || []).filter(pt => pt && pt.zoneId === z.id && pt.hp > 0);
              const dHere = state.lastDeath && state.lastDeath.zoneId === z.id;
              let h = '';
              if (zp.length) h += `<div><b style="color:#38f5c8">🐾 Thú tại đây (${zp.length}):</b> ${zp.slice(0, 4).map(pt => `${escHtml(pt.name)} (${Math.round(pt.x || 0)}, ${Math.round(pt.y || 0)})`).join(', ')}${zp.length > 4 ? '…' : ''}</div>`;
              if (dHere) h += `<div style="color:#ff7b7b"><b>✕ Vị trí chết gần nhất:</b> (${state.lastDeath.x}, ${state.lastDeath.y})</div>`;
              return h;
            })()}
            ${z.desc ? `<div class="wm-desc">${escHtml(z.desc)}</div>` : ''}
          </div>
          <div class="wm-dir-title">🧭 4 Hướng Giáp Ranh (chạm để xem)</div>
          <div class="wm-neighbors-grid">
            ${renderDirBtn('⬆', 'Phía Bắc', nb.north)}
            ${renderDirBtn('⬅', 'Phía Tây', nb.west)}
            ${renderDirBtn('➡', 'Phía Đông', nb.east)}
            ${renderDirBtn('⬇', 'Phía Nam', nb.south)}
          </div>
          ${caveLinks.length ? `<div class="wm-caves"><span>🕳 Hang động:</span>${caveLinks.map(pt => {
            const cz = window.KNG.ZONES[pt.target];
            return `<button type="button" class="wm-cave-btn" data-wm-pick="${cz.id}">${escHtml(cz.name)}</button>`;
          }).join('')}</div>` : ''}
          ${canTp ? `<button type="button" class="pixel-btn cyan wm-tp-btn" id="wm-do-tp">🌀 Dịch Chuyển Tới Đây</button>` : ''}
        `;

        infoPane.querySelectorAll('[data-wm-pick]').forEach(btn => {
          btn.onclick = () => selectWorldMapZone(btn.dataset.wmPick);
        });
        const tpBtn = infoPane.querySelector('#wm-do-tp');
        if (tpBtn) tpBtn.onclick = () => teleportToZoneSafe(z.id);
      };

      if (mapCv) {
        mapCv.onclick = (ev) => {
          if (!window.KNG.Render || !window.KNG.Render.hitTestWorldMap) return;
          const hit = window.KNG.Render.hitTestWorldMap(mapCv, ev.clientX, ev.clientY);
          if (hit) selectWorldMapZone(hit.id);
        };
      }
      selectWorldMapZone(selectedZId);
    } else if (type === 'dummy') {
      const dum = extra || (state.entities || []).find(e => e.isDummy);
      if (!dum) { closeModal(); return; }
      title.textContent = '🎯 Bù Nhìn Tập Luyện (DPS Dummy)';
      body.innerHTML = `<div class="card active" style="text-align:center">
        <div class="card-title">Bù Nhìn Cố Định (0% Bị Đẩy Lùi)</div>
        <div class="card-sub">Vị trí hiện tại: <b>${Math.round(dum.x)}, ${Math.round(dum.y)}</b> • DPS trực tiếp: <b style="color:var(--gold)">${dum.liveDps || 0}</b></div>
        <div class="form-row" style="justify-content:center;margin-top:10px">
          <button class="pixel-btn cyan" id="dum-move">📍 Di Dời Vị Trí</button>
          <button class="pixel-btn gold" id="dum-reset">🔄 Reset DPS</button>
        </div>
      </div>`;
      body.querySelector('#dum-move').onclick = () => { state.relocatingDummy = true; closeModal(); toast('Nhấn vào vị trí mới trong Doanh Trại để đặt Bù Nhìn (Esc hủy)!', 'info'); };
      body.querySelector('#dum-reset').onclick = () => { dum.dmgLog = []; dum.liveDps = 0; toast('🔄 Đã xóa bộ đếm DPS về 0!', 'good'); openModal('dummy', dum); };
    } else if (type === 'vault') {
      const vLv = (state.campLevels && state.campLevels.vault) || 1;
      const cap = vLv * 40;
      const used = Object.values(state.vaultStorage || {}).reduce((a, b) => a + b, 0);
      title.textContent = `🧰 Rương Tổng Doanh Trại [Lv.${vLv}] (${used}/${cap} vật phẩm)`;
      if (!state.vaultStorage) state.vaultStorage = {};
      const pMaxWv = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
      const pCurWv = window.KNG.Taming.getInvWeight(state.inv);
      const isPortV = window.innerHeight > window.innerWidth;
      body.innerHTML = `<div class="ark-split-grid ark-v151">
        ${_v151 ? _v151.renderArkLeftPane({ state, leftTab: arkLeftTab, filter: arkFilter, search: arkSearch, sortMode: arkSortMode, selectedToken: arkSelectedToken, selectedRecipeIdx: arkSelectedRecipeIdx, pCurW: pCurWv, pMaxW: pMaxWv, isPortrait: isPortV, hasTarget: true, stationId: 'workbench', spdMult: getCraftSpeedFactor('workbench'), getAvailMat }) : renderPlayerInvPane('')}
        ${_v151 ? _v151.renderArkCenterHeroPane(state, petCenterTab, state.activePet) : ''}
        <div class="ark-col" data-drop-zone="target" data-vault-storage="1">
          <div class="ark-col-head"><span>📦 TRONG RƯƠNG TỔNG</span><button class="ark-sort-btn" data-ark-sort="target">⇅</button></div>
          <div class="ark-btn-row">
            <button class="pixel-btn cyan" id="v-take-all">« Lấy Tất Cả</button>
            <button class="pixel-btn gold" id="go-up-vault">⛺ Nâng Cấp</button>
          </div>
          <div class="ark-item-grid">${renderInvCells(state.vaultStorage, 'target', 'data-vget')}</div>
        </div>
      </div>`;
      if (_v151) bindArkV151Common(body, () => openModal('vault', 'keep_tab'), { getTargetInvFn: () => state.vaultStorage, stationId: 'workbench' });
      else bindPlayerInvPane(body, () => openModal('vault'), () => state.vaultStorage, null);
      body.querySelectorAll('[data-vget]').forEach(b => b.onclick = () => {
        window.KNG.Taming.transferItem(state.vaultStorage, state.inv, b.dataset.vget, arkTransferMult, null);
        saveGame(true); openModal('vault', 'keep_tab');
      });
      body.querySelector('#v-take-all').onclick = () => {
        Object.keys(state.vaultStorage).forEach(k => window.KNG.Taming.transferItem(state.vaultStorage, state.inv, k, 'all', null));
        saveGame(true); openModal('vault', 'keep_tab');
      };
      body.querySelector('#go-up-vault').onclick = () => openModal('camp');
    } else if (type === 'whistle') {
      title.textContent = '📣 Còi Chỉ Huy Chiến Thuật (V / . / ,)';
      body.innerHTML = `<div class="form-row" style="margin-bottom:8px">
          <button class="pixel-btn danger" id="gw-aim-atk">🎯 Chỉ Định Tấn Công (.)</button>
          <button class="pixel-btn green" id="gw-aim-rally">🚩 Chọn Khu Vực Tập Trung (,)</button>
        </div><div class="form-row" style="margin-bottom:8px">
          <button class="pixel-btn cyan" id="gw-fol">👣 Tất cả Đi Theo</button>
          <button class="pixel-btn gold" id="gw-stp">✋ Tất cả Dừng Lại</button>
          <button class="pixel-btn" id="gw-pass">🕊 Tất cả Thụ Động (Rút quân)</button>
        </div><h4>Chế Độ Di Chuyển (cả đàn)</h4><div class="form-row">` +
        window.KNG.Taming.MOVE_MODES.map(m => `<button class="pixel-btn gold" data-fmm="${m.id}">${m.icon} ${m.label}</button>`).join('') +
        `</div><h4>Khoảng Cách Đi Theo</h4><div class="form-row">` +
        window.KNG.Taming.FOLLOW_DISTS.map(f => `<button class="pixel-btn" data-ffd="${f.id}">${f.label}</button>`).join('') +
        `</div><h4>Thái Độ Chiến Đấu (cả đàn)</h4><div class="form-row">` +
        window.KNG.Taming.COMBAT_STANCES.map(c => `<button class="pixel-btn cyan" data-fcs="${c.id}">${c.icon} ${c.label}</button>`).join('') + `</div>`;
      body.querySelector('#gw-aim-atk').onclick = () => { closeModal(); startWhistleAim('attack'); };
      body.querySelector('#gw-aim-rally').onclick = () => { closeModal(); startWhistleAim('rally'); };
      body.querySelector('#gw-fol').onclick = () => { fireGroupWhistle('follow'); closeModal(); };
      body.querySelector('#gw-stp').onclick = () => { fireGroupWhistle('stop'); closeModal(); };
      body.querySelector('#gw-pass').onclick = () => {
        window.KNG.Taming.setFlockBehavior(state.pets, { combatStance: 'passive' });
        (state.pets || []).forEach(pt => { pt.whistleTarget = null; pt.aiTarget = null; });
        toast('🕊 Toàn đàn đã chuyển Thụ Động & Rút quân!', 'info');
        saveGame(true); closeModal();
      };
      body.querySelectorAll('[data-fmm]').forEach(b => b.onclick = () => { window.KNG.Taming.setFlockBehavior(state.pets, { moveMode: b.dataset.fmm }, state.player.x, state.player.y); toast(`📣 Cả đàn: ${b.textContent}`, 'good'); saveGame(true); });
      body.querySelectorAll('[data-ffd]').forEach(b => b.onclick = () => { window.KNG.Taming.setFlockBehavior(state.pets, { followDist: b.dataset.ffd }); toast(`📣 Khoảng cách: ${b.textContent}`, 'info'); saveGame(true); });
      body.querySelectorAll('[data-fcs]').forEach(b => b.onclick = () => { window.KNG.Taming.setFlockBehavior(state.pets, { combatStance: b.dataset.fcs }); toast(`📣 Chiến đấu: ${b.textContent}`, 'good'); saveGame(true); });
    } else if (type === 'dino_inv') {
      const ent = extra;
      lastTamingTargetRef = ent;
      if (!ent.tameInv) ent.tameInv = {};
      const foods = ((window.KNG.Taming && window.KNG.Taming.getSpeciesTamingFoods) ? window.KNG.Taming.getSpeciesTamingFoods(ent.spec) : [{ id: 'berry', mult: 1.0 }])
        .slice().sort((a, b) => (Number(b.mult) || 0) - (Number(a.mult) || 0));
      const bestFood = foods[0] || { id: 'berry', mult: 1.0 };
      const bestIt = window.KNG.ITEMS[bestFood.id] || { icon: '🍎', name: bestFood.id };
      const bestCnt = state.inv[bestFood.id] || 0;
      const bestFoodBanner = `<div class="card active" style="margin:6px 0;padding:6px 8px;border-color:rgba(250,204,21,0.65);background:rgba(120,53,15,0.22);font-size:11px">⭐ Món thuần nhanh nhất: <span class="kng-mat-chip" data-item-tip="${bestFood.id}">${hdIcon(bestFood.id, bestIt.icon, 16)} <b>${escHtml(bestIt.name)}</b></span> <b style="color:var(--gold)">(×${bestFood.mult} tốc độ)</b> • Đang có: <b>${bestCnt}</b></div>`;
      const wakeSec = _arkWS && _arkWS.getTorporWakeupSeconds ? _arkWS.getTorporWakeupSeconds(ent) : (ent.wakeupSec || 0);
      const wakeFmt = _arkWS && _arkWS.formatTorporTime ? _arkWS.formatTorporTime(wakeSec) : `${wakeSec}s`;
      const tameInvSummary = Object.entries(ent.tameInv).filter(([, q]) => q > 0).map(([id, q]) => {
        const it = window.KNG.ITEMS[id] || { icon: '📦', name: id };
        return `${it.icon} ${it.name} ×${q}`;
      }).join(' • ');
      title.textContent = `💤 Túi Đồ Thuần Hóa — [Lv.${ent.lv}] ${ent.name}`;
      const liveBars = (window.KNG.ArkHudOverhaul && window.KNG.ArkHudOverhaul.renderTamingLiveBarsHtml)
        ? window.KNG.ArkHudOverhaul.renderTamingLiveBarsHtml(ent)
        : `<p>Tiến độ: <b>${ent.tameProg || 0}%</b> • Torpor: <b>${Math.round(ent.torpor)}/${ent.maxTorpor || 100}</b></p>`;
      body.innerHTML = `${liveBars}
        ${bestFoodBanner}
        <p class="card-sub" style="margin-top:4px">⏱ Tỉnh sau: <b style="color:var(--gold)">${wakeFmt}</b> • Tự động ưu tiên ăn món hệ số cao nhất trong túi thú.</p>
        <p class="card-sub">🎒 Túi thức ăn thú: <b>${tameInvSummary || 'Trống'}</b></p>
        <div class="form-row" style="flex-wrap:wrap;gap:4px">
          ${foods.map(f => {
            const it = window.KNG.ITEMS[f.id];
            const cnt = state.inv[f.id] || 0;
            return `<button class="pixel-btn ${f.mult>=4.5?'gold':''}" data-feed="${f.id}" ${cnt<=0?'disabled':''}>${it.icon} ${it.name} <small>${f.mult}x</small> (${cnt})</button>
              ${cnt>0?`<button class="pixel-btn cyan" data-put-tame="${f.id}" title="Bỏ vào túi tự ăn">+Túi</button>`:''}`;
          }).join('')}
          <button class="pixel-btn" data-feed="narcotic" ${(state.inv.narcotic||0)<=0?'disabled':''}>💉 Thuốc Gây Mê (${state.inv.narcotic||0})</button>
        </div>`;
      body.querySelectorAll('[data-feed]').forEach(b => b.onclick = () => {
        window.KNG.Taming.feedSleeping(ent, b.dataset.feed, state, { toast, floater, closeModal, addTamedPet });
        if (!ent.dead) openModal('dino_inv', ent);
      });
      body.querySelectorAll('[data-put-tame]').forEach(b => b.onclick = () => {
        const fid = b.dataset.putTame;
        const cnt = state.inv[fid] || 0;
        if (cnt <= 0) return;
        const moveQty = Math.min(cnt, 5);
        state.inv[fid] -= moveQty;
        if (state.inv[fid] <= 0) delete state.inv[fid];
        ent.tameInv[fid] = (ent.tameInv[fid] || 0) + moveQty;
        const it = window.KNG.ITEMS[fid];
        toast(`🎒 Đã bỏ ${moveQty} ${it ? it.name : fid} vào túi thuần hóa!`, 'good');
        saveGame(true);
        openModal('dino_inv', ent);
      });
    } else if (type === 'campfire') {
      title.textContent = '🔥 Lửa Trại Chính — Nướng Thịt & Nấu Thức Ăn';
      const pMaxWc = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
      const pCurWc = window.KNG.Taming.getInvWeight(state.inv);
      const isPortC = window.innerHeight > window.innerWidth;
      const cookBatch = (inMap, outId, label, maxTimes, outQty) => {
        const mult = outQty || 1;
        let can = Infinity;
        Object.entries(inMap).forEach(([k, v]) => { can = Math.min(can, Math.floor((state.inv[k] || 0) / v)); });
        const times = maxTimes === 'all' ? can : Math.min(can, maxTimes);
        if (times <= 0) { toast('Không đủ nguyên liệu!', 'bad'); return; }
        Object.entries(inMap).forEach(([k, v]) => {
          state.inv[k] = (state.inv[k] || 0) - v * times;
          if (state.inv[k] <= 0) delete state.inv[k];
        });
        addItem(outId, times * mult);
        if (outId === 'cooked_meat') advanceTutorial(1);
        toast(`🔥 Đã nấu ${times * mult} ${label}!`, 'good');
        saveGame(true);
        openModal('campfire', 'keep_tab');
      };
      const canStew = (state.inv.meat || 0) >= 1 && (state.inv.berry || 0) >= 4;
      body.innerHTML = `<div class="ark-split-grid ark-v151 cf-modal-grid">
        ${_v151 ? _v151.renderArkLeftPane({ state, leftTab: 'inv', hideCraftTab: true, filter: arkFilter, search: arkSearch, sortMode: arkSortMode, selectedToken: arkSelectedToken, selectedRecipeIdx: arkSelectedRecipeIdx, pCurW: pCurWc, pMaxW: pMaxWc, isPortrait: isPortC, hasTarget: false, stationId: 'workbench', spdMult: getCraftSpeedFactor('workbench'), getAvailMat }) : renderPlayerInvPane('')}
        ${_v151 ? _v151.renderArkCenterHeroPane(state, petCenterTab, state.activePet) : ''}
        <div class="ark-col cf-cook-col">
          <div class="ark-col-head"><span>🔥 NƯỚNG THỊT &amp; NẤU THỨC ĂN</span></div>
          <div class="cf-cook-list">
            <div class="stat-row cf-cook-row"><span data-item-tip="meat">🥩→🍖 Thịt Nướng (${state.inv.meat||0})</span><span class="cf-cook-btns">
              <button type="button" class="pixel-btn gold" data-ck="meat:1" ${(state.inv.meat||0)<1?'disabled':''}>×1</button>
              <button type="button" class="pixel-btn gold" data-ck="meat:5" ${(state.inv.meat||0)<5?'disabled':''}>×5</button>
              <button type="button" class="pixel-btn gold" data-ck="meat:all" ${(state.inv.meat||0)<1?'disabled':''}>Tất cả</button>
            </span></div>
            <div class="stat-row cf-cook-row"><span data-item-tip="fish">🐟→🍖 Cá Nướng (${state.inv.fish||0})</span><span class="cf-cook-btns">
              <button type="button" class="pixel-btn gold" data-ck="fish:1" ${(state.inv.fish||0)<1?'disabled':''}>×1</button>
              <button type="button" class="pixel-btn gold" data-ck="fish:5" ${(state.inv.fish||0)<5?'disabled':''}>×5</button>
              <button type="button" class="pixel-btn gold" data-ck="fish:all" ${(state.inv.fish||0)<1?'disabled':''}>Tất cả</button>
            </span></div>
            <div class="stat-row cf-cook-row"><span data-item-tip="prime_meat">🍗→🍖 Thịt Đùi Nướng (${state.inv.prime_meat||0})</span><span class="cf-cook-btns">
              <button type="button" class="pixel-btn gold" data-ck="prime:1" ${(state.inv.prime_meat||0)<1?'disabled':''}>×1</button>
              <button type="button" class="pixel-btn gold" data-ck="prime:5" ${(state.inv.prime_meat||0)<5?'disabled':''}>×5</button>
              <button type="button" class="pixel-btn gold" data-ck="prime:all" ${(state.inv.prime_meat||0)<1?'disabled':''}>Tất cả</button>
            </span></div>
            <div class="stat-row cf-cook-row"><span>🍲 Súp Thịt Quả (<span data-item-tip="meat">1 Thịt</span> + <span data-item-tip="berry">4 Quả</span> → <span data-item-tip="cooked_meat">2 Thịt Nướng</span>)</span><span class="cf-cook-btns">
              <button type="button" class="pixel-btn green" data-ck="stew:1" ${canStew?'':'disabled'}>×1</button>
              <button type="button" class="pixel-btn green" data-ck="stew:5" ${canStew?'':'disabled'}>×5</button>
              <button type="button" class="pixel-btn green" data-ck="stew:all" ${canStew?'':'disabled'}>Tất cả</button>
            </span></div>
          </div>
          <div class="bh-egg-hint" style="margin-top:6px">⚗️ Để pha <b>Thuốc Hồi Máu, Thuốc Mê, Đạn Mê &amp; Kibble</b>, hãy dùng <b>Bàn Giả Kim &amp; Cối Chày</b> (hoặc Cối Chày Dã Chiến).</div>
          <div class="bh-egg-hint" style="margin-top:4px">🔥 Để nung <b>Thỏi Sắt, Than Củi &amp; Hợp Kim</b>, hãy dùng <b>Lò Nung Nguyên Liệu</b>.</div>
          <div class="bh-egg-hint" style="margin-top:4px">🥚 Để ấp trứng thụ tinh &amp; lai tạo đột biến, hãy dùng <b>Lò Ấp Sinh Học &amp; Trứng</b>.</div>
        </div>
      </div>`;
      if (_v151) bindArkV151Common(body, () => openModal('campfire', 'keep_tab'), { stationId: 'workbench' });
      body.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => {
        const [k, q] = b.dataset.ck.split(':');
        const n = q === 'all' ? 'all' : Number(q);
        if (k === 'meat') cookBatch({ meat: 1 }, 'cooked_meat', 'Thịt Nướng', n);
        else if (k === 'fish') cookBatch({ fish: 1 }, 'cooked_meat', 'Cá Nướng', n);
        else if (k === 'prime') cookBatch({ prime_meat: 1 }, 'cooked_prime', 'Thịt Đùi Nướng', n);
        else if (k === 'stew') cookBatch({ meat: 1, berry: 4 }, 'cooked_meat', 'Súp Thịt Quả', n, 2);
      });
    } else if (type === 'craft_workbench' || type === 'craft_alchemy') {
      const isAlch = (type === 'craft_alchemy');
      const stId = isAlch ? 'alchemy_table' : 'workbench';
      const fieldBuild = (extra && typeof extra === 'object' && extra.fieldBuild) ? extra.fieldBuild : null;
      const wbLv = (state.campLevels && state.campLevels[stId]) || 1;
      const spdMult = getCraftSpeedFactor(stId);
      const stInv = getStationInv(stId);
      const pMaxWb = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
      const pCurWb = window.KNG.Taming.getInvWeight(state.inv);
      const isPortWb = window.innerHeight > window.innerWidth;
      title.textContent = isAlch
        ? `${fieldBuild ? '⚗️ Cối Chày Dã Chiến' : `⚗️ Bàn Giả Kim & Cối Chày [Lv.${wbLv}/10]`} — Tốc độ x${spdMult.toFixed(2)}`
        : `${fieldBuild ? '⚒️ Bàn Chế Tạo Dã Chiến' : `⚒ Bàn Chế Tạo Thủ Công [Lv.${wbLv}/10]`} — Tốc độ x${spdMult.toFixed(2)}`;
      const qList = state.craftQueue || [];
      const queueHtml = `<div class="craft-queue-box">
        <div style="font-size:10px;font-weight:800;color:var(--cyan);margin-bottom:3px">⏱ HÀNG ĐỢI (${qList.length})${state.gmInstantCraft?' • ⚡ GM 0.1s':''}</div>
        ${qList.length ? qList.map((j, qi) => {
          const rec = window.KNG.RECIPES[j.recipeIdx] || {};
          const rName = rec.out ? ((window.KNG.ITEMS[rec.out]||{}).name||rec.out) : rec.outWeapon ? ((window.KNG.WEAPONS.find(x=>x.id===rec.outWeapon)||{}).name||rec.outWeapon) : rec.outArmor ? ((window.KNG.ARMORS.find(x=>x.id===rec.outArmor)||{}).name||rec.outArmor) : (rec.outPet||'Món');
          const pct = Math.min(100, Math.round((j.prog / Math.max(0.1, j.unitTime)) * 100));
          return `<div class="craft-job-row"><span><b>${rName}</b> ${qi===0?`<span id="cj-prog-txt">${j.done}/${j.qty} (${Math.max(0,j.unitTime-j.prog).toFixed(1)}s)</span>`:`(${j.done}/${j.qty})`}</span><button class="pixel-btn danger" style="font-size:9px;padding:1px 5px" data-cjcancel="${j.id}">✕</button>${qi===0?`<div class="craft-prog-bar"><div id="cj-prog-fill" style="width:${pct}%"></div></div>`:''}</div>`;
        }).join('') : '<small>Chưa có lệnh chế tạo nào.</small>'}
      </div>`;
      body.innerHTML = `<div class="ark-split-grid ark-v151">
        ${_v151 ? _v151.renderArkLeftPane({ state, leftTab: arkLeftTab, filter: arkFilter, search: arkSearch, sortMode: arkSortMode, selectedToken: arkSelectedToken, selectedRecipeIdx: arkSelectedRecipeIdx, pCurW: pCurWb, pMaxW: pMaxWb, isPortrait: isPortWb, hasTarget: true, stationId: stId, stationFilter: stId, spdMult, getAvailMat }) : renderPlayerInvPane('')}
        ${_v151 ? _v151.renderArkCenterHeroPane(state, petCenterTab, state.activePet) : ''}
        <div class="ark-col" data-drop-zone="target" data-station-id="${stId}">
          <div class="ark-col-head"><span>${isAlch ? '⚗️ KHO GIẢ KIM & HÀNG ĐỢI' : '📦 KHO TRẠM & HÀNG ĐỢI'}</span><button class="ark-sort-btn" data-ark-sort="target">⇅</button></div>
          ${queueHtml}
          <div class="ark-btn-row">
            <button class="ark-deposit-mat-btn" id="st-dep-mats">📥 Đổ NL</button>
            <button class="pixel-btn cyan" id="st-take-all">« Lấy Hết</button>
            ${!isAlch ? '<button class="pixel-btn gold" id="st-repair-all">🔧 Sửa Tất Cả</button>' : ''}
            ${fieldBuild ? '<button class="pixel-btn danger" id="st-dismantle">🔨 Thu Hồi</button>' : ''}
          </div>
          <div class="ark-item-grid">${renderInvCells(stInv, 'target', 'data-stget')}</div>
        </div>
      </div>`;
      if (_v151) bindArkV151Common(body, () => openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab'), { getTargetInvFn: () => stInv, stationId: stId, stationFilter: stId });
      else bindPlayerInvPane(body, () => openModal(type, fieldBuild ? { fieldBuild } : undefined), () => stInv, null);
      body.querySelectorAll('[data-cjcancel]').forEach(b => b.onclick = () => { cancelCraftJob(b.dataset.cjcancel); openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab'); });
      body.querySelectorAll('[data-stget]').forEach(b => b.onclick = () => { window.KNG.Taming.transferItem(stInv, state.inv, b.dataset.stget, arkTransferMult, null); saveGame(true); openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab'); });
      body.querySelector('#st-take-all').onclick = () => { Object.keys(stInv).forEach(k => window.KNG.Taming.transferItem(stInv, state.inv, k, 'all', null)); saveGame(true); openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab'); };
      const depBtn = body.querySelector('#st-dep-mats');
      if (depBtn) depBtn.onclick = () => {
        let moved = 0, skippedPinned = 0;
        Object.keys(state.inv).forEach(k => {
          if (getItemCat(k) === 'mat' && (state.inv[k] || 0) > 0) {
            if (isPinnedOnHotbar(k, 'item')) { skippedPinned++; return; }
            moved += window.KNG.Taming.transferItem(state.inv, stInv, k, 'all', null).moved;
          }
        });
        const pinNote = skippedPinned > 0 ? ` (Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ)` : '';
        if (moved > 0) toast(`📥 Đã đổ ${moved} nguyên liệu vào Kho Trạm!${pinNote}`, 'good');
        else if (skippedPinned > 0) toast(`📌 Đã giữ lại ${skippedPinned} vật phẩm đang gắn trên Thanh Công Cụ.`, 'info');
        else toast('Không còn nguyên liệu trong túi.', 'info');
        saveGame(true); openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab');
      };
      const stRepAll = body.querySelector('#st-repair-all');
      if (stRepAll) stRepAll.onclick = () => {
        if (window.KNG.ArkDurabilityV226) {
          window.KNG.ArkDurabilityV226.repairAllBroken(state, { context: type, toast, recalcStats, saveGame, updateHUD });
          openModal(type, fieldBuild ? { fieldBuild } : 'keep_tab');
        }
      };
      const stDm = body.querySelector('#st-dismantle');
      if (stDm && fieldBuild && window.KNG.ArkSurvivalV220 && window.KNG.ArkSurvivalV220.dismantleBuild) {
        stDm.onclick = () => { window.KNG.ArkSurvivalV220.dismantleBuild(fieldBuild, state, { addItem, saveGame, toast, updateHUD }); closeModal(); };
      }
    } else if (type === 'enhance') {
      title.textContent = '✨ Bàn Nâng Cấp Chỉ Số (Cường Hóa +1→+15 • Tinh Luyện • Tiềm Năng)';
      const tabs = `<div class="tech-tabs">
        <button class="pixel-btn ${activeEnhTab==='upgrade'?'gold':''}" data-et="upgrade">⚒ Cường Hóa (+1→+15)</button>
        <button class="pixel-btn ${activeEnhTab==='reroll'?'gold':''}" data-et="reroll">💎 Tinh Luyện Dòng Phụ</button>
        <button class="pixel-btn ${activeEnhTab==='train'?'gold':''}" data-et="train">🔥 Rèn Tiềm Năng</button>
        <button class="pixel-btn green" id="enh-repair-all">🔧 Sửa Tất Cả</button>
      </div>`;
      const equipList = [
        ...state.ownedWeapons
          .filter(id => id && id !== 'fists')
          .map(id => {
            const w = window.KNG.WEAPONS.find(x => x.id === id);
            if (!w || w.id === 'fists' || w.name === 'Tay Không') return null;
            return { key: 'w:' + id, rawId: id, name: w.name, icon: w.icon, kind: 'Vũ khí/Công cụ' };
          }),
        ...state.ownedArmors.map(id => {
          const a = window.KNG.ARMORS.find(x => x.id === id);
          return a ? { key: 'a:' + id, rawId: id, name: a.name, icon: a.icon, kind: 'Giáp' } : null;
        }),
        ...['saddle_land', 'saddle_water', 'saddle_air', 'saddle_sauropod', 'saddle_quantum', 'saddle_mythic']
          .filter(id => window.KNG.ITEMS[id] && (state.inv[id] || 0) > 0)
          .map(id => ({ key: 's:' + id, rawId: id, name: window.KNG.ITEMS[id].name, icon: window.KNG.ITEMS[id].icon, kind: 'Yên cưỡi' }))
      ].filter(Boolean);
      let cur = null, enh = null;
      if (equipList.length > 0) {
        if (!equipList.some(x => x.key === selectedEnhKey)) selectedEnhKey = equipList[0].key;
        cur = equipList.find(x => x.key === selectedEnhKey) || equipList[0];
        enh = getEnh(cur.key);
      } else {
        selectedEnhKey = '';
      }

      let content = '';
      if (activeEnhTab === 'upgrade' || activeEnhTab === 'reroll') {
        if (!cur || !enh) {
          content = `<div class="card enh-empty-card">
            <div class="card-title">⚠️ Chưa có trang bị hợp lệ để nâng cấp</div>
            <p class="card-sub">Không thể cường hóa hoặc tinh luyện <b>Tay Không</b>. Hãy chế tạo ít nhất 1 Vũ khí, Công cụ, mảnh Giáp hoặc sở hữu Yên cưỡi trong túi đồ để sử dụng Bàn Nâng Cấp Chỉ Số!</p>
            <div class="form-row" style="margin-top:8px">
              <button type="button" class="pixel-btn gold" id="enh-go-craft">⚒ Mở Bàn Chế Tạo</button>
              <button type="button" class="pixel-btn cyan" id="enh-go-bag">🎒 Mở Balo</button>
            </div>
          </div>`;
        } else if (activeEnhTab === 'upgrade') {
          const forgeLv = (state.campLevels && state.campLevels.forge) || 1;
          const charms = state.inv.protect_charm || 0;
          const willCharm = enhUseCharm && enh.lv >= 9 && charms > 0;
          const rate = willCharm ? 100 : getEnhanceSuccessRate(enh.lv, forgeLv, enh.pity || 0);
          const dur = getEnhanceDuration(enh.lv);
          const cost = { iron_ingot: 1 + Math.floor(enh.lv / 2), crystal: enh.lv >= 4 ? Math.ceil((enh.lv - 3) / 2) : 0, alloy: enh.lv >= 7 ? Math.ceil((enh.lv - 6) / 2) : 0, energy_core: enh.lv >= 11 ? 1 : 0 };
          const ce = Object.entries(cost).filter(([, v]) => v > 0);
          const cStr = ce.map(([k, v]) => `<span class="kng-mat-chip ${(state.inv[k]||0)<v?'ing-miss':'ing-ok'}" data-item-tip="${k}" title="Chạm xem nguồn kiếm">${hdIcon(k, (window.KNG.ITEMS[k]||{}).icon||'📦', 16)}${v}(${state.inv[k]||0})</span>`).join(' ');
          const can = !state.enhanceJob && enh.lv < 15 && ce.every(([k, v]) => (state.inv[k]||0) >= v);
          const ejHtml = state.enhanceJob ? `<div class="craft-queue-box" style="margin-top:6px"><b>🔥 Đang rèn lên +${state.enhanceJob.targetLv} (${state.enhanceJob.rate}%)</b> <span id="ej-prog-txt">Còn ${Math.max(0, state.enhanceJob.dur - state.enhanceJob.prog).toFixed(1)}s</span><div class="craft-prog-bar"><div id="ej-prog-fill" style="width:${Math.min(100, Math.round(state.enhanceJob.prog/Math.max(0.1,state.enhanceJob.dur)*100))}%"></div></div></div>` : '';
          content = `<div class="form-row"><select id="enh-sel">${equipList.map(x => `<option value="${x.key}" ${x.key===selectedEnhKey?'selected':''}>${x.icon} ${x.name} (+${getEnh(x.key).lv})</option>`).join('')}</select></div>
            <div class="card ${enh.lv>=10?'enh-glow':'active'}">
              <div class="card-title">${hdIcon(cur.rawId, cur.icon, 26)} ${cur.name} <span class="badge gold">+${enh.lv}/15</span></div>
              <div class="card-sub">${cur.kind} • Chỉ số chính: <b>+${enh.lv * 10}%</b> • Tỉ lệ: <b style="color:${rate===100?'var(--green)':'var(--gold)'}">${rate}%</b> • Thời gian rèn: <b>${dur.toFixed(1)}s</b> (Lò Lv.${forgeLv} +${forgeLv}%)</div>
              ${enh.pity > 0 ? `<div class="card-sub" style="color:var(--cyan)">✨ Điểm may mắn (Pity): +${enh.pity * 5}%</div>` : ''}
              ${enh.lv >= 9 && enh.lv < 15 ? `<label style="display:flex;align-items:center;gap:6px;font-size:11px;margin:4px 0"><input type="checkbox" id="enh-charm" ${enhUseCharm?'checked':''}> 🛡️ Dùng <b>Bùa Bảo Hộ</b> (Còn: ${charms}) — Đảm bảo <b>100% thành công</b></label>` : ''}
              <p class="card-sub">🛡️ An toàn tuyệt đối: Thất bại chỉ tốn nguyên liệu, <b>không vỡ/không tụt cấp trang bị</b>!</p>
              ${enh.lv >= 15 ? '<span class="badge green">ĐẠT CẤP TỐI ĐA +15!</span>' : `<div style="font-size:11px;margin:4px 0">Chi phí: ${cStr}</div><button class="pixel-btn ${can?'gold':''}" id="enh-go" ${can?'':'disabled'}>${state.enhanceJob?'🔥 Đang rèn...':`✨ Cường Hóa lên +${enh.lv + 1}`}</button>`}
              ${ejHtml}
            </div>`;
        } else {
          const subHtml = (enh.substats || []).length
            ? enh.substats.map(sid => { const so = window.KNG.ENHANCE_SUBSTATS.find(x => x.id === sid); return so ? `<span class="substat-tag">${so.label}</span>` : ''; }).join('')
            : '<small>Chưa có dòng chỉ số phụ.</small>';
          content = `<div class="form-row"><select id="enh-sel">${equipList.map(x => `<option value="${x.key}" ${x.key===selectedEnhKey?'selected':''}>${x.icon} ${x.name} (+${getEnh(x.key).lv})</option>`).join('')}</select></div>
            <div class="card ${enh.lv>=10?'enh-glow':''}">
              <div class="card-title">${hdIcon(cur.rawId, cur.icon, 26)} ${cur.name} — Dòng Phụ Hiện Tại</div>
              <div style="margin:6px 0">${subHtml}</div>
              <div class="form-row">
                <button class="pixel-btn cyan" id="rr-elem" ${(state.inv.element_crystal||0)<2?'disabled':''}>💎 Tinh Luyện Nguyên Tố (<span data-item-tip="element_crystal">2 TTNT</span>)</button>
                <button class="pixel-btn" id="rr-gran" ${(state.inv.granite||0)<4?'disabled':''}>🧱 Tẩy Luyện Đá (<span data-item-tip="granite">4 Hoa Cương</span>)</button>
                <button class="pixel-btn gold" id="rr-bp" ${(state.inv.black_pearl||0)<1?'disabled':''}>⚫ Siêu Khảm (<span data-item-tip="black_pearl">1 Ngọc Đen</span> — 2–3 dòng)</button>
              </div>
            </div>`;
        }
      } else {
        const seals = window.KNG.ANCIENT_SEALS.filter(s => (state.inv[s.id]||0) > 0);
        content = `<div class="card active"><div class="card-title">Đổi Nguyên Liệu Boss / Ấn Ký Dư → +5 Điểm Tiềm Năng Thưởng</div>
          <div class="card-sub">Điểm dư Nhân vật: <b>${state.player.statPts}</b> ${state.activePet ? `• Thú đang gọi (${state.activePet.name}): <b>${state.activePet.statPts}</b>` : '• (Chưa gọi thú)'}</div>
          <div class="form-row" style="margin-top:8px">
            <button class="pixel-btn gold" data-trn="player:boss_tribute" ${(state.inv.boss_tribute||0)<1?'disabled':''}><span data-item-tip="boss_tribute">🏺 1 Cổ Vật</span> → +5 Điểm Tướng</button>
            <button class="pixel-btn cyan" data-trn="player:energy_core" ${(state.inv.energy_core||0)<2?'disabled':''}><span data-item-tip="energy_core">🔋 2 Lõi Quang Tử</span> → +5 Điểm Tướng</button>
            <button class="pixel-btn green" data-trn="pet:boss_tribute" ${!state.activePet||(state.inv.boss_tribute||0)<1?'disabled':''}><span data-item-tip="boss_tribute">🏺 1 Cổ Vật</span> → +5 Điểm Thú</button>
            ${seals.map(s => `<button class="pixel-btn" data-trn="player:${s.id}"><span data-item-tip="${s.id}">${s.icon} 1 ${s.name}</span> → +5 Điểm Tướng</button>`).join('')}
          </div></div>`;
      }
      body.innerHTML = tabs + content;
      body.querySelectorAll('[data-et]').forEach(b => b.onclick = () => { activeEnhTab = b.dataset.et; openModal('enhance'); });
      const goCr = body.querySelector('#enh-go-craft'); if (goCr) goCr.onclick = () => openModal('craft_workbench');
      const goBg = body.querySelector('#enh-go-bag'); if (goBg) goBg.onclick = () => openModal('bag');
      const enhRepAll = body.querySelector('#enh-repair-all');
      if (enhRepAll) enhRepAll.onclick = () => {
        if (window.KNG.ArkDurabilityV226) {
          window.KNG.ArkDurabilityV226.repairAllBroken(state, { context: 'enhance', toast, recalcStats, saveGame, updateHUD });
          openModal('enhance');
        }
      };
      const sel = body.querySelector('#enh-sel'); if (sel) sel.onchange = () => { selectedEnhKey = sel.value; openModal('enhance'); };
      const chCb = body.querySelector('#enh-charm'); if (chCb) chCb.onchange = () => { enhUseCharm = chCb.checked; openModal('enhance'); };
      const ego = body.querySelector('#enh-go');
      if (ego && cur && enh) ego.onclick = () => { startEnhanceJob(cur.key, enhUseCharm); openModal('enhance'); };
      const doReroll = (costObj, minCnt, maxCnt) => {
        if (!cur || !enh) return;
        Object.entries(costObj).forEach(([k, v]) => { state.inv[k] -= v; });
        const pool = [...window.KNG.ENHANCE_SUBSTATS];
        const cnt = minCnt + Math.floor(Math.random() * (maxCnt - minCnt + 1));
        const picked = [];
        for (let i = 0; i < cnt && pool.length; i++) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
        enh.substats = picked; toast(`💎 Đã khảm ${picked.length} dòng chỉ số phụ!`, 'good'); saveGame(true); openModal('enhance');
      };
      const r1 = body.querySelector('#rr-elem'); if (r1 && cur && enh) r1.onclick = () => doReroll({ element_crystal: 2 }, 1, 3);
      const r2 = body.querySelector('#rr-gran'); if (r2 && cur && enh) r2.onclick = () => doReroll({ granite: 4 }, 1, 2);
      const r3 = body.querySelector('#rr-bp'); if (r3 && cur && enh) r3.onclick = () => doReroll({ black_pearl: 1 }, 2, 3);
      body.querySelectorAll('[data-trn]').forEach(b => b.onclick = () => {
        const [tgt, mat] = b.dataset.trn.split(':');
        const qty = mat === 'energy_core' ? 2 : 1;
        if ((state.inv[mat]||0) < qty) return;
        state.inv[mat] -= qty;
        if (tgt === 'pet' && state.activePet) { state.activePet.pendingPts = (state.activePet.pendingPts || 0) + 5; toast(`🔥 ${state.activePet.name} nhận +5 Điểm Chờ (cộng để +5 Lv)!`, 'good'); }
        else { state.player.statPts += 5; toast('🔥 Nhân vật nhận +5 Điểm Tiềm Năng thưởng!', 'good'); }
        saveGame(true); openModal('enhance');
      });
    } else if (type === 'bag') {
      const p = state.player;
      const cap = getPlayerMaxLevel();
      const pMaxW = window.KNG.Taming.getPlayerMaxWeight(p) + getBestiaryBonuses().weightBonus;
      const pCurW = window.KNG.Taming.getInvWeight(state.inv);
      const isPort = window.innerHeight > window.innerWidth;
      const mountedPet = state.mounted ? state.activePet : null;
      if (!mountedPet) petCenterTab = 'player';
      title.textContent = `🎒 Balo & Chế Tạo — ${p.name} [Lv.${p.lv}/${cap}]`;
      if (_v151) {
        body.innerHTML = `<div class="ark-split-grid ark-v151">
          ${_v151.renderArkLeftPane({
            state, leftTab: arkLeftTab, filter: arkFilter, search: arkSearch, sortMode: arkSortMode,
            selectedToken: arkSelectedToken, selectedRecipeIdx: arkSelectedRecipeIdx,
            pCurW, pMaxW, isPortrait: isPort, hasTarget: false,
            stationId: 'workbench', spdMult: getCraftSpeedFactor('workbench'), getAvailMat
          })}
          ${_v151.renderArkCenterHeroPane(state, petCenterTab, mountedPet)}
          ${_v151.renderArkRightStatsPane(state, cap, pMaxW, arkStatStep)}
        </div>`;
        bindArkV151Common(body, () => openModal('bag', 'keep_tab'), { stationId: 'workbench', petObj: mountedPet });
      }
    } else if (type === 'pets') {
      title.textContent = `🐾 Quản Lý Thú Thuần Hóa (${state.pets.length}) — Ra trận: ${countDeployedPets()}/${MAX_DEPLOYED_PETS}`;
      const petTopBar = `<div class="form-row" style="margin-bottom:6px"><button class="pixel-btn cyan" id="pets-go-bestiary">📖 Mở Đồ Giám (Bestiary)</button><button class="pixel-btn gold" id="pets-go-whistle">📣 Còi Lệnh Cả Đàn</button></div>`;
      if (!state.pets.length) { body.innerHTML = petTopBar + '<p>Chưa có thú nuôi! Dùng 4 cách: Bắt con non (E), Bắn gây mê + Túi đồ thú (E), Trộm trứng + Ấp + Gắn kết Imprint, EMP + Bộ Giải Mã!</p>'; body.querySelector('#pets-go-bestiary').onclick = () => openModal('bestiary'); body.querySelector('#pets-go-whistle').onclick = () => openModal('whistle'); return; }
      const petMultBar = petTopBar + `<div class="stat-mult-bar">` + [[1,'x1'],[5,'x5'],[10,'x10'],['max','MAX']].map(([mv, lb]) =>
        `<button class="pixel-btn ${statAllocMult===mv?'gold':''}" data-pmult="${mv}">${lb}</button>`
      ).join('') + `</div>`;
      const pAddLbl = statAllocMult === 'max' ? 'MAX' : `+${statAllocMult}`;
      body.innerHTML = petMultBar + `<div class="grid-cards">` + state.pets.map(pet => {
        const act = state.activePet && state.activePet.uid === pet.uid;
        const mm = pet.moveMode || 'follow', cs = pet.combatStance || 'neutral', fd = pet.followDist || 'med';
        const mmObj = window.KNG.Taming.MOVE_MODES.find(x => x.id === mm) || { label: 'Đi theo' };
        const zName = pet.zoneId ? ((window.KNG.ZONES[pet.zoneId] && window.KNG.ZONES[pet.zoneId].name) || pet.zoneId) : 'Trong Viên Nang';
        const gObj = window.KNG.GENDERS && window.KNG.GENDERS[pet.gender || 'male'];
        const availPts = (pet.pendingPts || 0) + (pet.statPts || 0);
        return `<div class="card ${act?'active':''}">
          <div class="card-title">${window.KNG.Taming.getBehaviorIcons(pet)} ${pet.imprinted?'★ ':''}[Lv.${pet.lv}] ${gObj?`<span style="color:${gObj.color}">${gObj.symbol}</span> `:''}${escHtml(pet.name)}</div>
          <div class="card-sub"><span class="badge ${pet.habitat}">${pet.habitat.toUpperCase()}</span> ${gObj?gObj.name:''} • ${pet.saddle?'✅ Yên':'Chưa Yên'} • Điểm: <b style="color:var(--gold)">${availPts}${availPts>0?' ⬆️':''}</b></div>
          <div class="card-sub" style="color:${pet.zoneId===state.zoneId?'#7cffb2':'#ffe28a'}">📍 Đang ở: <b>${zName}</b>${pet.zoneId ? ` (${Math.round(pet.x || 0)}, ${Math.round(pet.y || 0)})` : ''} — ${mmObj.label}</div>
          <div style="font-size:10px">HP ${pet.hp}/${pet.maxHp} • ATK ${pet.atk}</div>
          <div class="form-row">
            <select data-pmm="${pet.uid}">${window.KNG.Taming.MOVE_MODES.map(x=>`<option value="${x.id}" ${mm===x.id?'selected':''}>${x.icon} ${x.label}</option>`).join('')}</select>
            <select data-pfd="${pet.uid}">${window.KNG.Taming.FOLLOW_DISTS.map(x=>`<option value="${x.id}" ${fd===x.id?'selected':''}>KC: ${x.label}</option>`).join('')}</select>
            <select data-pcs="${pet.uid}">${window.KNG.Taming.COMBAT_STANCES.map(x=>`<option value="${x.id}" ${cs===x.id?'selected':''}>${x.icon} ${x.label}</option>`).join('')}</select>
          </div>
          <div class="form-row">
            <button class="pixel-btn ${act&&pet.zoneId===state.zoneId?'green':'cyan'}" data-ap="${pet.uid}">📍 Triệu hồi</button>
            ${pet.zoneId?`<button class="pixel-btn danger" data-rcp="${pet.uid}">🔮 Thu Nang</button>`:''}
            <button class="pixel-btn danger" data-relp="${pet.uid}">🕊 Thả</button>
            ${!pet.saddle && (window.KNG.canSpeciesRide ? window.KNG.canSpeciesRide(sp, pet) : true) ? `<button class="pixel-btn gold" data-sp="${pet.uid}">Gắn Yên</button>` : ''}
            ${pet.hatched && !pet.imprinted?`<button class="pixel-btn cyan" data-im="${pet.uid}">Gắn kết +20%</button>`:''}
          </div>
          ${availPts>0?`<div class="form-row"><button class="pixel-btn gold" data-ps="${pet.uid}:hp">${pAddLbl} HP</button><button class="pixel-btn gold" data-ps="${pet.uid}:atk">${pAddLbl} ATK</button><button class="pixel-btn gold" data-ps="${pet.uid}:spd">${pAddLbl} SPD</button><button class="pixel-btn gold" data-ps="${pet.uid}:sta">${pAddLbl} STA</button></div>`:''}
          ${(pet.allocatedCount || 0) > 0 ? `<div class="form-row"><button class="pixel-btn danger" data-prst="${pet.uid}">🔄 Tẩy điểm Thú</button></div>` : ''}
        </div>`;
      }).join('') + `</div>`;
      body.querySelectorAll('[data-pmm]').forEach(s => s.onchange = () => { const pt = state.pets.find(x=>x.uid===s.dataset.pmm); pt.moveMode = s.value; if(s.value==='stay'||s.value==='wander'){ pt.anchorX=pt.x||state.player.x; pt.anchorY=pt.y||state.player.y; } saveGame(true); openModal('pets'); });
      const pBest = body.querySelector('#pets-go-bestiary'); if (pBest) pBest.onclick = () => openModal('bestiary');
      const pWhi = body.querySelector('#pets-go-whistle'); if (pWhi) pWhi.onclick = () => openModal('whistle');
      body.querySelectorAll('[data-pfd]').forEach(s => s.onchange = () => { state.pets.find(x=>x.uid===s.dataset.pfd).followDist = s.value; saveGame(true); });
      body.querySelectorAll('[data-pcs]').forEach(s => s.onchange = () => { state.pets.find(x=>x.uid===s.dataset.pcs).combatStance = s.value; saveGame(true); openModal('pets'); });
      body.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => {
        const pt = state.pets.find(x => x.uid === b.dataset.ap); if (!pt) return;
        const dep = deployPetSafely(pt, state.player.x, state.player.y);
        if (!dep.ok) { toast(dep.msg, 'bad'); return; }
        state.activePet = pt; state.mounted = false; state.flying = false;
        toast(`📍 Đã triệu hồi ${pt.name} về vị trí thoáng bên cạnh!`, 'good');
        saveGame(true); openModal('pets');
      });
      body.querySelectorAll('[data-rcp]').forEach(b => b.onclick = () => {
        const pt = state.pets.find(x => x.uid === b.dataset.rcp); if (!pt) return;
        pt.zoneId = null; pt.statusEffects = {};
        if (state.activePet && state.activePet.uid === pt.uid) { state.activePet = null; state.mounted = false; state.flying = false; }
        toast(`🔮 Đã thu ${pt.name} vào Viên Nang!`, 'info');
        saveGame(true); openModal('pets');
      });
      body.querySelectorAll('[data-relp]').forEach(b => b.onclick = () => {
        const pt = state.pets.find(x => x.uid === b.dataset.relp); if (!pt) return;
        confirmReleasePetToWild(pt);
      });
      body.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { const r = window.KNG.Taming.equipSaddle(state.pets.find(x => x.uid === b.dataset.sp), state); toast(r.msg, r.ok?'good':'bad'); openModal('pets'); });
      body.querySelectorAll('[data-im]').forEach(b => b.onclick = () => { window.KNG.Taming.imprintPet(state.pets.find(x => x.uid === b.dataset.im)); toast('★ Đã Gắn Kết (Imprint) +20% chỉ số vĩnh viễn!', 'good'); openModal('pets'); });
      body.querySelectorAll('[data-pmult]').forEach(b => b.onclick = () => { statAllocMult = b.dataset.pmult === 'max' ? 'max' : Number(b.dataset.pmult); openModal('pets'); });
      body.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { const [u, s] = b.dataset.ps.split(':'); window.KNG.Taming.allocatePetStat(state.pets.find(x => x.uid === u), s, statAllocMult); saveGame(true); openModal('pets'); });
      body.querySelectorAll('[data-prst]').forEach(b => b.onclick = () => {
        const pt = state.pets.find(x => x.uid === b.dataset.prst); if (!pt) return;
        if (!state.isAdmin) {
          if ((state.inv.mindwipe_tonic || 0) > 0) state.inv.mindwipe_tonic -= 1;
          else if (state.player.gold >= 300) state.player.gold -= 300;
          else { toast('Cần 1 Thuốc Tái Thiết (hoặc 300G) để tẩy điểm thú!', 'bad'); return; }
        }
        const rf = window.KNG.Taming.resetPetStats(pt);
        toast(`🔄 Đã tẩy điểm ${pt.name}! Hoàn trả ${rf && rf.refunded !== undefined ? rf.refunded : rf} điểm (giữ Imprint +20% & Taming Bonus).`, 'good');
        saveGame(true); openModal('pets');
      });
    } else if (type === 'pet_detail') {
      const pet = extra || state.activePet;
      if (!pet) { closeModal(); return; }
      lastPetDetailRef = pet;
      const sp = window.KNG.CREATURE_MAP[pet.creatureId] || {};
      window.KNG.Taming.ensurePetInventory(pet, sp);
      if (_arkWS && _arkWS.ensureArkBaseStats) _arkWS.ensureArkBaseStats(pet, sp);
      const pMaxW = window.KNG.Taming.getPlayerMaxWeight(state.player) + getBestiaryBonuses().weightBonus;
      const pCurW = window.KNG.Taming.getInvWeight(state.inv);
      const isRidingThis = !!(state.mounted && state.activePet && state.activePet.uid === pet.uid);
      const wbInfo = _arkWS ? _arkWS.getMountWeightBreakdownARK(pet, state.player, state.inv, isRidingThis) : null;
      const mMaxW = wbInfo ? wbInfo.maxWeight : getEffectivePetMaxWeight(pet);
      const mCurW = wbInfo ? wbInfo.totalWeight : window.KNG.Taming.getInvWeight(pet.inv, pet.creatureId);
      const mPct = Math.min(100, Math.round((mCurW / Math.max(1, mMaxW)) * 100));
      const isPortP = window.innerHeight > window.innerWidth;
      const rightTab = window.KNG._petRightTab === 'inv' ? 'inv' : 'stats';
      const rightTabs = `<div class="ark-pane-tabs">
        <button type="button" class="ark-pane-tab ${rightTab === 'stats' ? 'active' : ''}" data-prt="stats">📊 CHỈ SỐ</button>
        <button type="button" class="ark-pane-tab ${rightTab === 'inv' ? 'active' : ''}" data-prt="inv">📦 KHO THÚ</button>
      </div>`;
      const rightBody = rightTab === 'stats'
        ? (_v151 && _v151.renderArkPetLiveStatsHtml ? _v151.renderArkPetLiveStatsHtml(pet, sp) : '')
        : `<div class="ark-weight-bar"><div class="wfill ${mPct>=95?'over':''}" style="width:${mPct}%"></div><span>⚖️ ${mCurW}/${mMaxW} kg</span></div>
           <div class="ark-btn-row"><button type="button" class="pixel-btn cyan" id="ark-take-all">« Lấy Hết</button><button type="button" class="pixel-btn green" id="ark-pet-eat">🍖 Cho Ăn</button></div>
           <div class="ark-item-grid ark-grid-5">${renderInvCells(pet.inv, 'target', 'data-from-pet', pet.creatureId)}</div>`;

      title.textContent = `🐾 ${window.KNG.Taming.getBehaviorIcons(pet)} [Lv.${pet.lv}] ${pet.name}`;
      body.innerHTML = `<div class="ark-split-grid ark-v151">
        ${_v151 ? _v151.renderArkLeftPane({ state, leftTab: 'inv', filter: arkFilter, search: arkSearch, sortMode: arkSortMode, selectedToken: arkSelectedToken, pCurW, pMaxW, isPortrait: isPortP, hasTarget: true }) : ''}
        ${_v151 ? _v151.renderArkCenterHeroPane(state, petCenterTab, pet) : ''}
        <div class="ark-col ark-right-stats" data-drop-zone="target">
          ${rightTabs}
          ${rightBody}
        </div>
      </div>`;
      if (_v151) bindArkV151Common(body, () => openModal('pet_detail', pet), { getTargetInvFn: () => pet.inv, targetMaxW: mMaxW, targetCreatureId: pet.creatureId, petObj: pet });
      body.querySelectorAll('[data-prt]').forEach(b => b.onclick = () => { window.KNG._petRightTab = b.dataset.prt; openModal('pet_detail', pet); });
      body.querySelectorAll('[data-pet-stat]').forEach(b => b.onclick = () => { window.KNG.Taming.allocatePetStat(pet, b.dataset.petStat, 1); saveGame(true); openModal('pet_detail', pet); });
      const pRst = body.querySelector('[data-pet-reset]');
      if (pRst) pRst.onclick = () => {
        if (!state.isAdmin) {
          if ((state.inv.mindwipe_tonic || 0) > 0) state.inv.mindwipe_tonic -= 1;
          else if (state.player.gold >= 300) state.player.gold -= 300;
          else { toast('Cần 1 Thuốc Tái Thiết (hoặc 300G) để tẩy điểm thú!', 'bad'); return; }
        }
        const rf = window.KNG.Taming.resetPetStats(pet);
        toast(`🔄 Đã tẩy điểm ${pet.name}! Hoàn trả ${rf && rf.refunded !== undefined ? rf.refunded : rf} điểm.`, 'good');
        saveGame(true); openModal('pet_detail', pet);
      };
      const pmBtn = body.querySelector('[data-pet-mount]'); if (pmBtn) pmBtn.onclick = () => { state.activePet = pet; closeModal(); toggleMount(); };
      const pcBtn = body.querySelector('[data-pet-cryo]'); if (pcBtn) pcBtn.onclick = () => { pet.zoneId = null; pet.statusEffects = {}; if (state.activePet && state.activePet.uid === pet.uid) { state.activePet = null; state.mounted = false; state.flying = false; } toast(`❄ Đã thu ${pet.name} vào Cryopod!`, 'info'); saveGame(true); closeModal(); updateHUD(); };
      const prnBtn = body.querySelector('[data-pet-rename]'); if (prnBtn) prnBtn.onclick = () => { const nn = prompt('Nhập tên mới cho thú:', pet.name); if (nn && nn.trim()) { pet.name = nn.trim().slice(0, 22); saveGame(true); updateHUD(); openModal('pet_detail', pet); } };
      const prlBtn = body.querySelector('[data-pet-release]'); if (prlBtn) prlBtn.onclick = () => confirmReleasePetToWild(pet);
      const tAll = body.querySelector('#ark-take-all');
      if (tAll) tAll.onclick = () => { Object.keys(pet.inv).forEach(id => window.KNG.Taming.transferItem(pet.inv, state.inv, id, 'all', null)); saveGame(true); openModal('pet_detail', pet); };
      const pEat = body.querySelector('#ark-pet-eat');
      if (pEat) pEat.onclick = () => {
        const fed = (_arkWS && _arkWS.forceFeedPet) ? _arkWS.forceFeedPet(pet, sp).ate : window.KNG.Taming.petAutoEatFromInv(pet, sp);
        toast(fed ? `🍖 ${pet.name} đã ăn!` : 'Đã đầy Đói hoặc kho thú chưa có thức ăn đúng hệ.', fed ? 'good' : 'info');
        saveGame(true); openModal('pet_detail', pet);
      };
      body.querySelectorAll('[data-from-pet]').forEach(el => el.onclick = () => {
        if (performance.now() < (window.KNG._justDraggedUntil || 0)) return;
        window.KNG.Taming.transferItem(pet.inv, state.inv, el.dataset.fromPet, 'all', null);
        saveGame(true); openModal('pet_detail', pet);
      });
    } else if (type === 'bestiary') {
      const bb = getBestiaryBonuses();
      const allSpecies = [...window.KNG.CREATURES, ...Object.values(window.KNG.BOSSES || {})];
      const zoneHints = {};
      Object.values(window.KNG.ZONES).forEach(z => (z.creatures || []).forEach(id => { if (!zoneHints[id]) zoneHints[id] = z.name; }));
      Object.values(window.KNG.BOSSES || {}).forEach(b => { if (b.zoneId && window.KNG.ZONES[b.zoneId]) zoneHints[b.id] = window.KNG.ZONES[b.zoneId].name; });
      title.textContent = `📖 Sổ Đồ Giám Sinh Thái (${allSpecies.length} loài) & 🗺 Bản Đồ Thế Giới`;
      body.innerHTML = `<div style="text-align:center;margin-bottom:8px"><canvas id="worldmap-canvas" width="520" height="240" style="max-width:100%;border:2px solid var(--gold);border-radius:6px;background:#0d2236"></canvas>
        <div class="card-sub">🟡 Bạn • 🟢 Đất liền • 🔵 Biển/Đảo • ☁️ Đảo Bay • 🟣 Hang động</div></div>
        <div class="card active" style="margin-bottom:6px">
          <div class="card-title">🏅 Tiến Độ Thuần Hóa: <b>${bb.count}/${bb.total} loài</b> ${bb.title ? `<span class="badge gold">${bb.title}</span>` : ''}</div>
          <div class="milestone-strip">
            <span class="milestone-chip ${bb.count>=10?'done':''}">10 loài: +30kg</span>
            <span class="milestone-chip ${bb.count>=25?'done':''}">25 loài: +25 STA</span>
            <span class="milestone-chip ${bb.count>=40?'done':''}">40 loài: +15% EXP</span>
            <span class="milestone-chip ${bb.count>=45?'done':''}">45 loài: +50kg +10% ATK 🏆</span>
          </div>
        </div>
        <div class="grid-cards">` + allSpecies.map(c => {
          const b = state.bestiary[c.id] || { seen: 0, killed: 0, tamed: 0, elements: [] };
          const unlocked = (b.seen || b.killed || b.tamed) > 0;
          const isBoss = !!c.id.startsWith('boss_');
          const sk = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(c, null);
          const prefIt = c.preferredFood && window.KNG.ITEMS[c.preferredFood];
          const spSpd = window.KNG.getSpeciesSpeeds ? window.KNG.getSpeciesSpeeds(c) : null;
          const spdExtra = spSpd
            ? ` (Đi ${Math.round((spSpd.walkMult || 1) * 100)}%/Chạy ${Math.round((spSpd.sprintMult || 1) * 100)}%${c.habitat === 'air' ? ' • Bay ' + Math.round((spSpd.flyMult || 1) * 100) + '%' : ''}${c.habitat === 'water' || (spSpd.waterMult && spSpd.waterMult > 1.2) ? ' • Bơi ' + Math.round((spSpd.waterMult || 1) * 100) + '%' : ''})`
            : '';
          const _tmB = (window.KNG.Taming && window.KNG.Taming.getTameMethod) ? window.KNG.Taming.getTameMethod(c) : { icon: '💤', label: 'Bắn Xỉu Cho Ăn', hint: '' };
          return `<div class="card ${unlocked?(isBoss?'active':''):'locked'}">
            <div style="display:flex;gap:8px;align-items:center">
              ${unlocked ? `<canvas class="bestiary-portrait" data-bp="${c.id}" width="42" height="42"></canvas>` : `<div class="bestiary-sil">${c.icon||'❓'}</div>`}
              <div style="min-width:0">
                <div class="card-title">${unlocked ? c.name : '??? Bí ẩn'} ${isBoss?'<span class="badge red">BOSS</span>':''}</div>
                <div class="card-sub"><span class="badge ${c.habitat||'land'}">${(c.habitat||'land').toUpperCase()}</span> ${c.mecha?'<span class="badge mecha">MECHA</span>':''}</div>
              </div>
            </div>
            ${unlocked
              ? `<div style="font-size:9.5px;color:#dbe6f5">HP ${c.hp} • ATK ${c.atk} • SPD ${c.spd}${spdExtra}<br>🎯 Cách thuần hóa: <b>${isBoss?'👹 Siêu Boss':`${_tmB.icon} ${_tmB.label}`}</b><br><span style="color:#fde68a">${isBoss?'Hạ để nhận Cổ Vật & công thức Boss':escHtml(_tmB.hint)}</span><br>Ăn: ${prefIt?prefIt.icon+prefIt.name:'—'} • Chiêu: ${sk?sk.icon+' '+sk.name:'Cận chiến'}<br>Gặp:${b.seen} Hạ:${b.killed} Thuần:${b.tamed}</div>`
              : `<div class="card-sub">📍 Gợi ý: ${zoneHints[c.id] || 'Thế giới hoang dã'}</div>`}
          </div>`;
        }).join('') + `</div>`;
      setTimeout(() => {
        window.KNG.Render.renderWorldMap(document.getElementById('worldmap-canvas'), state);
        if (window.KNG.Render.drawPetPortrait) {
          body.querySelectorAll('[data-bp]').forEach(cv => {
            window.KNG.Render.drawPetPortrait(cv, { creatureId: cv.dataset.bp, gender: 'male', element: null });
          });
        }
      }, 30);
    } else if (type === 'quests') {
      ensureDailyQuests(state);
      const v250 = window.KNG.V250;
      const today = new Date().toISOString().slice(0, 10), canAtt = state.attendance.lastClaim !== today;
      const qList = state.dailyQuests.list || [];
      const doneCnt = qList.filter(q => q.prog >= q.goal).length;
      const msState = state.dailyQuests.milestones || { m3: false, m6: false };
      const milestones = (v250 && v250.DAILY_MILESTONES) || [];
      title.textContent = `📅 Điểm Danh 7 Ngày & 6 Nhiệm Vụ Ngày (${doneCnt}/${qList.length})`;

      const renderChips = (itemsMap) => Object.entries(itemsMap || {}).map(([k, v]) => {
        const it = window.KNG.ITEMS[k] || { icon: '📦', name: k };
        return `<span class="kng-mat-chip" data-item-tip="${k}" title="Chạm xem thông tin ${escHtml(it.name)}">${hdIcon(k, it.icon, 14)}×${v}</span>`;
      }).join(' ');

      const msHtml = `<div class="dq-milestones">` + milestones.map(ms => {
        const claimed = !!msState[ms.id];
        const ready = !claimed && doneCnt >= ms.req;
        return `<div class="dq-ms-card ${claimed ? 'is-claimed' : ready ? 'is-ready' : ''}">
          <div class="dq-ms-head"><b>🎁 ${escHtml(ms.label)}</b><span class="badge ${claimed ? 'green' : ready ? 'gold' : ''}">${claimed ? 'Đã nhận' : `${Math.min(doneCnt, ms.req)}/${ms.req}`}</span></div>
          <div class="card-sub">💰+${ms.gold.toLocaleString('vi-VN')}G • ✨+${ms.exp.toLocaleString('vi-VN')} EXP</div>
          <div class="quest-item-chips">${renderChips(ms.items)}</div>
          <button type="button" class="pixel-btn ${ready ? 'gold' : ''}" data-dqms="${ms.id}" ${ready ? '' : 'disabled'}>${claimed ? '✓ Xong' : 'Mở Rương'}</button>
        </div>`;
      }).join('') + `</div>`;

      const dqRows = qList.map(q => {
        const ready = q.prog >= q.goal && !q.claimed;
        return `<div class="stat-row dq-quest-row">
          <div>
            <div><b>${escHtml(q.title)}</b> (${q.prog}/${q.goal})</div>
            <div class="quest-item-chips" style="margin-top:2px">
              <span class="kng-mat-chip" style="color:var(--gold)">💰+${q.rewardGold}G</span>
              <span class="kng-mat-chip" style="color:var(--cyan)">✨+${q.rewardExp} EXP</span>
              ${renderChips(q.rewardItems)}
            </div>
          </div>
          <button type="button" class="pixel-btn ${ready ? 'gold' : ''}" data-cq="${q.id}" ${ready ? '' : 'disabled'}>${q.claimed ? 'Xong' : 'Nhận'}</button>
        </div>`;
      }).join('');

      body.innerHTML = `<div class="grid-cards">` + window.KNG.ATTENDANCE_REWARDS.map(r => {
        const cl = r.day <= state.attendance.day, nx = r.day === (state.attendance.day % 7) + 1 && canAtt;
        return `<div class="card ${cl?'active':''}"><div class="card-title">${r.label}</div><div class="card-sub">💰+${r.gold}G ${r.exp?'+'+r.exp+'EXP':''}</div><div class="quest-item-chips">${renderChips(r.items)}</div>${nx?'<button class="pixel-btn gold" id="att-go">Nhận</button>':`<span class="badge">${cl?'Đã nhận':'Khóa'}</span>`}</div>`;
      }).join('') + `</div><h4 style="margin-top:10px">🎁 Rương Mốc Ngày</h4>${msHtml}<h4 style="margin-top:8px">📜 Nhiệm Vụ Hằng Ngày (${doneCnt}/${qList.length})</h4>${dqRows}`;

      const ab = body.querySelector('#att-go');
      if (ab) ab.onclick = () => {
        const nd = (state.attendance.day % 7) + 1, rw = window.KNG.ATTENDANCE_REWARDS[nd - 1];
        state.attendance.day = nd; state.attendance.lastClaim = today; state.player.gold += rw.gold;
        if (rw.exp) grantExp(rw.exp); Object.entries(rw.items||{}).forEach(([k,v])=>addItem(k,v));
        toast(`Đã nhận quà ${rw.label}!`, 'good'); saveGame(true); updateHUD(); openModal('quests');
      };
      body.querySelectorAll('[data-dqms]').forEach(b => b.onclick = () => {
        const ms = milestones.find(x => x.id === b.dataset.dqms);
        if (!ms || msState[ms.id] || doneCnt < ms.req) return;
        msState[ms.id] = true;
        state.player.gold += ms.gold;
        grantExp(ms.exp);
        Object.entries(ms.items || {}).forEach(([k, v]) => addItem(k, v));
        toast(`🎉 Mở ${ms.label}: +${ms.gold}G, +${ms.exp} EXP & vật phẩm quý!`, 'good');
        saveGame(true); updateHUD(); openModal('quests');
      });
      body.querySelectorAll('[data-cq]').forEach(b => b.onclick = () => {
        const q = qList.find(x => x.id === b.dataset.cq);
        if (q && !q.claimed && q.prog >= q.goal) {
          q.claimed = true; state.player.gold += q.rewardGold; grantExp(q.rewardExp);
          Object.entries(q.rewardItems || {}).forEach(([k, v]) => addItem(k, v));
          toast(`✅ Nhận thưởng: +${q.rewardGold}G, +${q.rewardExp} EXP!`, 'good');
          saveGame(true); updateHUD(); updateTrackerUI(); openModal('quests');
        }
      });
    } else if (type === 'giftcode') {
      title.textContent = '🎁 Nhập Giftcode (12 Mã Quà)';
      body.innerHTML = `<div class="form-row"><input id="gc-in" placeholder="VD: TANTHU2026"><button class="pixel-btn gold" id="gc-ok">Đổi quà</button></div>
        <p class="card-sub">Đã dùng: ${state.redeemedCodes.length}/12 • Gợi ý: <code>TANTHU2026</code>, <code>XAYNHA999</code>, <code>THOSANPRO</code>, <code>KYNGUYENTHEP</code>, <code>VIPGITHUB</code>, <code>DEVMASTER</code>...</p>`;
      body.querySelector('#gc-ok').onclick = () => {
        const c = body.querySelector('#gc-in').value.trim().toUpperCase(), gc = window.KNG.GIFTCODES[c];
        if (!gc) { toast('Mã không hợp lệ!', 'bad'); return; }
        if (state.redeemedCodes.includes(c)) { toast('Đã dùng mã này rồi!', 'bad'); return; }
        state.redeemedCodes.push(c); if (gc.gold) state.player.gold += gc.gold; if (gc.exp) grantExp(gc.exp);
        Object.entries(gc.items||{}).forEach(([k,v])=>addItem(k,v));
        toast(`🎁 Nhận ${gc.label}!`, 'good'); saveGame(true); openModal('giftcode');
      };
    } else if (type === 'rank') {
      const ev = window.KNG.MP.getActiveEvent();
      title.textContent = '🏆 Bảng Xếp Hạng & Sự Kiện';
      const rows = [{ name: state.player.name + ' (Bạn)', lv: state.player.lv, score: state.player.score },
        ...Object.values(state.peers).map(pr => ({ name: pr.name, lv: pr.lv, score: pr.lv * 180 })),
        { name: 'Thần Thú Săn Mồi', lv: 88, score: 18500 }, { name: 'Kỹ Sư Omega', lv: 72, score: 13200 }
      ].sort((a, b) => b.score - a.score);
      body.innerHTML = `<div class="card active" style="margin-bottom:8px"><div class="card-title">⚡ ${escHtml(ev.name)}</div><div class="card-sub">${escHtml(ev.desc)}</div></div>
        <table class="rpg-table"><thead><tr><th>#</th><th>Thợ Săn</th><th>Lv</th><th>Điểm</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escHtml(r.name)}</td><td>Lv.${r.lv}</td><td>${r.score}</td></tr>`).join('')}</tbody></table>`;
    } else if (type === 'seal_gate') {
      const g = extra;
      const v250 = window.KNG.V250;
      const spec = window.KNG.BOSSES[g.bossId];
      if (!spec) { title.textContent = '🚪 ' + g.name; body.innerHTML = '<p>Chưa tìm thấy thông tin Boss.</p>'; return; }
      const diffOrder = (v250 && v250.BOSS_DIFF_ORDER) || ['gamma', 'beta', 'alpha'];
      if (!diffOrder.includes(selectedAltarDiff)) selectedAltarDiff = 'beta';
      const diff = (v250 && v250.getBossDifficulty(selectedAltarDiff)) || { id: 'beta', label: 'Trung Bình (Beta)', short: 'Trung Bình', icon: '🟡', color: '#facc15', hpMult: 1, atkMult: 1, skillCdMult: 1, goldMult: 2, lootLabel: 'Vật phẩm Sử Thi', tier: 2 };
      const bp = (state.bossProgress && state.bossProgress[g.bossId]) || {};
      const tribMap = (v250 && v250.getAltarTribute) ? v250.getAltarTribute(g, diff.id) : { boss_tribute: 1 };
      const tribEntries = Object.entries(tribMap).filter(([, v]) => v > 0);
      const canSummon = tribEntries.every(([k, v]) => (state.inv[k] || 0) >= v);
      const scaledHp = Math.round(spec.hp * diff.hpMult);
      const scaledAtk = Math.round(spec.atk * diff.atkMult);
      const goldRw = (v250 && v250.getBossGoldReward) ? v250.getBossGoldReward(g.bossId, diff.id) : 1500;
      const tierUnlocks = (v250 && v250.BOSS_TIER_UNLOCKS && v250.BOSS_TIER_UNLOCKS[g.bossId]) || {};

      title.textContent = '🚪 ' + g.name;
      const diffTabsHtml = `<div class="altar-diff-tabs">` + diffOrder.map(dk => {
        const d = v250 ? v250.getBossDifficulty(dk) : { id: dk, icon: '🟡', short: dk, color: '#facc15' };
        const cleared = !!bp[dk];
        const mark = cleared ? (dk === 'alpha' ? ' 👑' : ' ✓') : '';
        return `<button type="button" class="altar-diff-btn ${selectedAltarDiff === dk ? 'active' : ''}" data-adiff="${dk}" style="--diff-col:${d.color}">
          <span>${d.icon} ${escHtml(d.short || d.label)}${mark}</span>
          <small>HP ×${d.hpMult.toFixed(2)} • ATK ×${d.atkMult.toFixed(2)}</small>
        </button>`;
      }).join('') + `</div>`;

      const tribHtml = tribEntries.map(([k, v]) => {
        const it = window.KNG.ITEMS[k] || { icon: '📦', name: k };
        const have = state.inv[k] || 0;
        const ok = have >= v;
        return `<span class="kng-mat-chip altar-trib-chip ${ok ? 'ing-ok' : 'ing-miss'}" data-item-tip="${k}" title="Chạm xem nguồn kiếm ${escHtml(it.name)}">
          ${hdIcon(k, it.icon, 18)} <b>${escHtml(it.name)}</b> ${have}/${v}
        </span>`;
      }).join('');

      const unlockRowsHtml = diffOrder.map(dk => {
        const d = v250.getBossDifficulty(dk);
        const pack = tierUnlocks[dk];
        if (!pack) return '';
        const cleared = !!bp[dk];
        const isCurrent = dk === diff.id;
        return `<div class="altar-unlock-row ${isCurrent ? 'is-cur' : ''} ${cleared ? 'is-done' : ''}">
          <span>${d.icon} <b>${escHtml(d.label)}:</b> ${escHtml(pack.label)}</span>
          <span class="badge ${cleared ? 'green' : (d.tier <= diff.tier ? 'gold' : '')}">${cleared ? '✓ Đã mở' : (d.tier <= diff.tier ? '🔓 Sẽ mở' : '🔒 Khóa')}</span>
        </div>`;
      }).join('');

      const cdPct = Math.round((1 / Math.max(0.4, diff.skillCdMult || 1)) * 100);
      body.innerHTML = `<div class="altar-panel">
        <div class="altar-boss-head">
          <div><b>${escHtml(spec.name)}</b> <small class="badge gold">Lv.${spec.lv}</small></div>
          <div style="font-size:10.5px;color:#cbd5e1">${escHtml(spec.title || 'Siêu Boss')} ${bp.alpha ? '<span class="boss-seal-badge alpha lit">🔴👑 ALPHA</span>' : ''}</div>
        </div>
        ${diffTabsHtml}
        <div class="altar-stat-grid">
          <div class="altar-stat-box"><small>❤️ Máu Boss</small><b>${scaledHp.toLocaleString('vi-VN')}</b></div>
          <div class="altar-stat-box"><small>⚔️ Sát thương</small><b>${scaledAtk.toLocaleString('vi-VN')}</b></div>
          <div class="altar-stat-box"><small>🛡️ Giáp / Chiêu</small><b>${spec.armor || 50} • ${cdPct}%</b></div>
          <div class="altar-stat-box gold"><small>💰 Thưởng Vàng</small><b>+${goldRw.toLocaleString('vi-VN')}G (×${diff.goldMult})</b></div>
        </div>
        <div class="altar-sec-label">🏺 Cống phẩm yêu cầu (chạm icon xem nguồn kiếm):</div>
        <div class="altar-trib-row">${tribHtml}</div>
        <div class="altar-sec-label">🎁 Thưởng độ khó ${diff.icon} ${escHtml(diff.label)}: <b style="color:${diff.color}">${escHtml(diff.lootLabel)}</b></div>
        <div class="altar-unlock-list">${unlockRowsHtml}</div>
        <div class="form-row" style="margin-top:8px">
          <button type="button" class="pixel-btn ${canSummon ? (diff.id === 'alpha' ? 'danger' : 'gold') : ''}" id="sg-1" style="flex:1" ${canSummon ? '' : 'disabled'}>
            ${diff.icon} Triệu Hồi ${escHtml(spec.name)} [${escHtml(diff.short)}]
          </button>
        </div>
      </div>`;

      body.querySelectorAll('[data-adiff]').forEach(btn => btn.onclick = () => {
        selectedAltarDiff = btn.dataset.adiff;
        openModal('seal_gate', g);
      });
      body.querySelector('#sg-1').onclick = () => {
        if (!tribEntries.every(([k, v]) => (state.inv[k] || 0) >= v)) {
          toast('Chưa đủ cống phẩm triệu hồi!', 'bad');
          return;
        }
        if (summonBoss(g.bossId, selectedAltarDiff) === false) { closeModal(); return; }
        tribEntries.forEach(([k, v]) => {
          state.inv[k] = Math.max(0, (state.inv[k] || 0) - v);
          if (state.inv[k] <= 0) delete state.inv[k];
        });
        saveGame(true);
        closeModal();
      };
    } else if (type === 'shop') {
      const v250 = window.KNG.V250;
      const goldNow = Math.floor(Number(state.player.gold) || 0);
      const isFair = !!(v250 && v250.isMerchantFairActive && v250.isMerchantFairActive(state));
      const effBuy = (bp) => (v250 && v250.getEffectiveBuyPrice) ? v250.getEffectiveBuyPrice(bp, state) : bp;
      const fairBanner = isFair ? `<div class="shop-fair-banner">🎪 <b>HỘI CHỢ THƯƠNG NHÂN ĐANG DIỄN RA!</b> Giảm 20% giá mua • Tăng 15% giá bán (an toàn cân bằng)</div>` : '';
      title.textContent = '🏪 Quầy Thương Nhân Vàng — Mua & Bán Vật Phẩm';
      const headHtml = `${fairBanner}<div class="shop-head-bar">
        <div class="shop-tabs">
          <button type="button" class="pixel-btn ${activeShopTab === 'buy' ? 'gold' : ''}" data-shtab="buy">🛒 Mua bằng Vàng</button>
          <button type="button" class="pixel-btn ${activeShopTab === 'sell' ? 'gold' : ''}" data-shtab="sell">💰 Bán đồ lấy Vàng</button>
        </div>
        <div class="shop-gold-badge">💰 <b>${goldNow.toLocaleString('vi-VN')}G</b></div>
      </div>`;

      let innerHtml = '';
      if (activeShopTab === 'buy' && v250) {
        const cats = v250.SHOP_CATEGORIES || [];
        const catBar = `<div class="shop-cat-bar">` + cats.map(c =>
          `<button type="button" class="pixel-btn ${activeShopCat === c.id ? 'cyan' : ''}" data-shcat="${c.id}">${c.icon} ${escHtml(c.name)}</button>`
        ).join('') + `</div>`;
        const list = (v250.SHOP_ITEMS || []).filter(it => it.cat === activeShopCat);
        const cards = list.map(entry => {
          const buyUnit = effBuy(entry.price);
          if (entry.kind === 'blueprint') {
            const owned = v250.isBlueprintOwned(entry, state);
            const canBuy = !owned && goldNow >= buyUnit;
            const tipId = entry.iconId || '';
            return `<div class="shop-card ${owned ? 'is-owned' : ''}">
              <div class="shop-card-top">
                <span class="shop-ic" ${tipId ? `data-item-tip="${tipId}"` : ''}>${tipId ? hdIcon(tipId, entry.icon, 26) : entry.icon}</span>
                <div class="shop-meta">
                  <div class="shop-name" ${tipId ? `data-item-tip="${tipId}"` : ''}>${escHtml(entry.name)}</div>
                  <div class="shop-sub">${escHtml(entry.desc || '')}</div>
                </div>
              </div>
              <div class="shop-buy-foot">
                <span class="shop-price">💰 ${buyUnit.toLocaleString('vi-VN')}G${isFair ? ` <s style="font-size:9.5px;opacity:0.65">${entry.price}G</s>` : ''}</span>
                ${owned
                  ? '<span class="badge green">✓ Đã sở hữu</span>'
                  : `<button type="button" class="pixel-btn ${canBuy ? 'gold' : ''}" data-shbp="${entry.id}" ${canBuy ? '' : 'disabled'}>Mua Bản Vẽ</button>`}
              </div>
            </div>`;
          }
          const it = window.KNG.ITEMS[entry.id] || { name: entry.id, icon: '📦' };
          const have = state.inv[entry.id] || 0;
          const p1 = buyUnit, p5 = buyUnit * 5, p10 = buyUnit * 10;
          return `<div class="shop-card">
            <div class="shop-card-top">
              <span class="shop-ic" data-item-tip="${entry.id}" title="Chạm xem thông tin">${hdIcon(entry.id, it.icon, 26)}</span>
              <div class="shop-meta">
                <div class="shop-name" data-item-tip="${entry.id}">${escHtml(it.name)}</div>
                <div class="shop-sub">Đang có: <b>${have}</b> • 💰 <b>${p1.toLocaleString('vi-VN')}G</b>/món${isFair ? ` <s style="opacity:0.6">${entry.price}G</s>` : ''}</div>
              </div>
            </div>
            <div class="shop-buy-btns">
              <button type="button" class="pixel-btn ${goldNow >= p1 ? 'gold' : ''}" data-shbuy="${entry.id}:1" ${goldNow >= p1 ? '' : 'disabled'}>x1</button>
              <button type="button" class="pixel-btn ${goldNow >= p5 ? 'cyan' : ''}" data-shbuy="${entry.id}:5" ${goldNow >= p5 ? '' : 'disabled'}>x5</button>
              <button type="button" class="pixel-btn ${goldNow >= p10 ? 'green' : ''}" data-shbuy="${entry.id}:10" ${goldNow >= p10 ? '' : 'disabled'}>x10</button>
            </div>
          </div>`;
        }).join('');
        innerHtml = `${catBar}<div class="shop-grid">${cards}</div>`;
      } else if (v250) {
        const sellFilters = [['all', 'Tất cả'], ['mat', 'Nguyên liệu'], ['food', 'Thức ăn'], ['other', 'Khác']];
        const filterBar = `<div class="shop-cat-bar">` + sellFilters.map(([fid, lbl]) =>
          `<button type="button" class="pixel-btn ${activeSellFilter === fid ? 'cyan' : ''}" data-shsf="${fid}">${lbl}</button>`
        ).join('') + `</div>`;
        const invRows = Object.entries(state.inv || {})
          .filter(([k, q]) => q > 0 && window.KNG.ITEMS[k])
          .filter(([k]) => {
            if (activeSellFilter === 'all') return true;
            const tp = (window.KNG.ITEMS[k] || {}).type || '';
            if (activeSellFilter === 'mat') return tp === 'mat';
            if (activeSellFilter === 'food') return tp === 'food';
            return tp !== 'mat' && tp !== 'food';
          })
          .sort((a, b) => (v250.getItemSellPrice(b[0], state) * b[1]) - (v250.getItemSellPrice(a[0], state) * a[1]));

        const rowsHtml = invRows.length ? invRows.map(([k, q]) => {
          const it = window.KNG.ITEMS[k];
          const unit = v250.getItemSellPrice(k, state);
          const isPin = isPinnedOnHotbar(k, 'item');
          const pinBadge = isPin ? '<span class="badge danger" title="Đang gắn trên Thanh Công Cụ — hãy tháo trước khi bán!">📌 Hotbar</span>' : '';
          const pinCls = isPin ? ' v194-btn-pinned' : '';
          return `<div class="shop-sell-row ${isPin ? 'is-pinned' : ''}">
            <div class="shop-sell-left">
              <span class="shop-ic" data-item-tip="${k}" title="Chạm xem thông tin">${hdIcon(k, it.icon, 24)}</span>
              <div>
                <div class="shop-name" data-item-tip="${k}">${escHtml(it.name)} ${pinBadge}</div>
                <div class="shop-sub">Có: <b>${q}</b> • Bán: <b style="color:var(--gold)">+${unit.toLocaleString('vi-VN')}G</b>/món</div>
              </div>
            </div>
            <div class="shop-buy-btns">
              <button type="button" class="pixel-btn gold${pinCls}" data-shsell="${k}:1" ${isPin || q < 1 ? 'disabled' : ''}>x1</button>
              <button type="button" class="pixel-btn cyan${pinCls}" data-shsell="${k}:5" ${isPin || q < 5 ? 'disabled' : ''}>x5</button>
              <button type="button" class="pixel-btn green${pinCls}" data-shsell="${k}:all" ${isPin || q < 1 ? 'disabled' : ''}>Bán hết</button>
            </div>
          </div>`;
        }).join('') : '<p class="card-sub" style="padding:10px">Không có vật phẩm nào phù hợp trong túi để bán.</p>';
        innerHtml = `${filterBar}<div class="shop-sell-list">${rowsHtml}</div>`;
      }

      body.innerHTML = headHtml + innerHtml;
      body.querySelectorAll('[data-shtab]').forEach(b => b.onclick = () => { activeShopTab = b.dataset.shtab; openModal('shop'); });
      body.querySelectorAll('[data-shcat]').forEach(b => b.onclick = () => { activeShopCat = b.dataset.shcat; openModal('shop'); });
      body.querySelectorAll('[data-shsf]').forEach(b => b.onclick = () => { activeSellFilter = b.dataset.shsf; openModal('shop'); });
      body.querySelectorAll('[data-shbuy]').forEach(b => b.onclick = () => {
        const [itemId, qStr] = b.dataset.shbuy.split(':');
        const qty = Math.max(1, Number(qStr) || 1);
        const entry = (v250.SHOP_ITEMS || []).find(x => x.id === itemId && x.kind !== 'blueprint');
        if (!entry) return;
        const cost = effBuy(entry.price) * qty;
        if ((state.player.gold || 0) < cost) { toast('Không đủ Tiền Vàng!', 'bad'); return; }
        state.player.gold -= cost;
        addItem(itemId, qty);
        if (!state.v220Stats) state.v220Stats = { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 };
        state.v220Stats.shopTrades = (state.v220Stats.shopTrades || 0) + 1;
        progressQuest('shop', 1);
        const it = window.KNG.ITEMS[itemId] || { name: itemId };
        toast(`🛒 Đã mua ${qty}× ${it.name} (-${cost.toLocaleString('vi-VN')}G)!`, 'good');
        saveGame(true); updateHUD(); openModal('shop');
      });
      body.querySelectorAll('[data-shbp]').forEach(b => b.onclick = () => {
        const entry = (v250.SHOP_ITEMS || []).find(x => x.id === b.dataset.shbp && x.kind === 'blueprint');
        if (!entry || v250.isBlueprintOwned(entry, state)) return;
        const cost = effBuy(entry.price);
        if ((state.player.gold || 0) < cost) { toast('Không đủ Tiền Vàng!', 'bad'); return; }
        state.player.gold -= cost;
        if (entry.unlockTech && !state.unlockedTech.includes(entry.unlockTech)) state.unlockedTech.push(entry.unlockTech);
        if (entry.unlockRecipe) {
          if (!Array.isArray(state.unlockedBossRecipes)) state.unlockedBossRecipes = [];
          if (!state.unlockedBossRecipes.includes(entry.unlockRecipe)) state.unlockedBossRecipes.push(entry.unlockRecipe);
        }
        if (!state.v220Stats) state.v220Stats = { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 };
        state.v220Stats.shopTrades = (state.v220Stats.shopTrades || 0) + 1;
        progressQuest('shop', 1);
        toast(`📜 Đã học ${entry.name} (-${cost.toLocaleString('vi-VN')}G)!`, 'good');
        saveGame(true); updateHUD(); openModal('shop');
      });
      body.querySelectorAll('[data-shsell]').forEach(b => b.onclick = () => {
        const [itemId, qStr] = b.dataset.shsell.split(':');
        if (isPinnedOnHotbar(itemId, 'item')) {
          toast('📌 Vật phẩm đang gắn trên Thanh Công Cụ — hãy tháo trước khi bán!', 'bad');
          return;
        }
        const have = state.inv[itemId] || 0;
        if (have <= 0) return;
        const qty = qStr === 'all' ? have : Math.min(have, Math.max(1, Number(qStr) || 1));
        const unit = v250.getItemSellPrice(itemId, state);
        const gain = unit * qty;
        state.inv[itemId] = have - qty;
        if (state.inv[itemId] <= 0) delete state.inv[itemId];
        state.player.gold = (state.player.gold || 0) + gain;
        if (!state.v220Stats) state.v220Stats = { visitedZones: ['camp'], smeltedCount: 0, shopTrades: 0, shopGoldEarned: 0 };
        state.v220Stats.shopTrades = (state.v220Stats.shopTrades || 0) + 1;
        state.v220Stats.shopGoldEarned = (state.v220Stats.shopGoldEarned || 0) + gain;
        progressQuest('shop', 1);
        const it = window.KNG.ITEMS[itemId] || { name: itemId };
        toast(`💰 Đã bán ${qty}× ${it.name} (+${gain.toLocaleString('vi-VN')}G)!`, 'good');
        saveGame(true); updateHUD(); openModal('shop');
      });
    } else if (type === 'tribe') {
      const mp = window.KNG.MP;
      title.textContent = '🏰 Tổ Đội (Party) & Bộ Lạc (Tribe — [L])';
      const peersArr = Object.entries(state.peers || {});
      let html = `<h4>🤝 Tổ Đội (${mp.party.members.length}/4) — Chia sẻ EXP &amp; Tắt sát thương đồng đội</h4>`;
      html += mp.party.members.length
        ? `<div class="form-row">${mp.party.members.map(m => `<span class="badge gold">${escHtml(m.name)} [Lv.${m.lv}]</span>`).join(' ')}<button class="pixel-btn danger" id="pt-leave">Rời Tổ Đội</button></div>`
        : '<p class="card-sub">Chưa có đồng đội. Khi bạn bè vào cùng Bộ Lạc, mời tại đây:</p>';
      if (peersArr.length) {
        html += `<div class="form-row">${peersArr.map(([pid, pr]) => `<button class="pixel-btn cyan" data-invp="${escHtml(pid)}">+ Mời ${escHtml(pr.name)}</button><button class="pixel-btn gold" data-trdp="${escHtml(pid)}">🤝 Giao dịch ${escHtml(pr.name)}</button>`).join('')}</div>`;
      }
      html += `<hr style="border-color:#3c4861;margin:10px 0"><h4>🏰 Bộ Lạc (Chơi Chung P2P theo Mã Mời)</h4>`;
      if (!state.tribe) {
        html += `<p class="card-sub">Tạo Bộ Lạc để nhận <b>mã mời 6 ký tự</b> gửi bạn bè, hoặc nhập mã Bộ Lạc của bạn bè để cùng vào chơi chung:</p>
          <div class="form-row"><input id="tr-name" placeholder="Tên Bộ Lạc" maxlength="28"><input id="tr-tag" placeholder="Tag (4 ký tự)" maxlength="4"><button class="pixel-btn gold" id="tr-create">Tạo Bộ Lạc</button></div>
          <div class="form-row"><input id="tr-join-code" placeholder="Nhập mã mời 6 ký tự" maxlength="6" style="text-transform:uppercase"><button class="pixel-btn cyan" id="tr-join">Gia Nhập Bộ Lạc</button></div>`;
      } else {
        const t = state.tribe;
        const stLbl = mp.status === 'host'
          ? '🟢 Chủ Bộ Lạc (Đang mở kết nối)'
          : mp.status === 'client'
            ? '🟢 Đã kết nối Chủ Bộ Lạc'
            : mp.status === 'connecting'
              ? '⏳ Đang kết nối...'
              : mp.hostOffline
                ? '🟡 Chủ chưa online — đang chơi đơn'
                : '⚪ Offline (chơi đơn)';
        html += `<p><b>[${escHtml(t.tag)}] ${escHtml(t.name)}</b> • Dùng chung nhà, cửa tự động &amp; thú thuần hóa.</p>
          <div class="stat-row" style="flex-wrap:wrap;gap:6px">
            <span>Mã mời: <b style="color:var(--gold);letter-spacing:1.5px">${escHtml(t.inviteCode || '------')}</b> • ${stLbl}</span>
            <span class="form-row" style="margin:0">
              <button class="pixel-btn gold" id="tr-copy-code">📋 Sao chép mã</button>
              ${(mp.status !== 'host' && mp.status !== 'client') ? `<button class="pixel-btn cyan" id="tr-reconnect">🔄 Kết nối lại</button>` : ''}
              <button class="pixel-btn danger" id="tr-leave">🚪 Rời Bộ Lạc</button>
            </span>
          </div>
          <div class="stat-row"><span>Thành viên: ${(t.members || []).map(m => `<b>${escHtml(m.name)}</b> (${escHtml(m.role)})`).join(', ')}</span>
          <button class="pixel-btn" id="tr-role">Đổi chức vụ</button></div>
          <h4>🧰 Rương Dùng Chung Bộ Lạc</h4>
          <div class="form-row">${Object.entries(t.storage || {}).map(([k, v]) => `<span class="badge">${(window.KNG.ITEMS[k]||{}).icon||'📦'} ${escHtml((window.KNG.ITEMS[k]||{}).name||k)}: ${v}</span>`).join(' ')}
          <button class="pixel-btn green" id="tr-dep-wood">Góp 5 Gỗ</button><button class="pixel-btn green" id="tr-dep-stone">Góp 5 Đá</button></div>
          <h4>📜 Nhật Ký Bộ Lạc (Tribe Log)</h4>
          <div style="max-height:110px;overflow-y:auto;background:#0d121a;padding:6px;border:1px solid #3c4861;border-radius:4px;font-size:10px">
            ${(t.log || []).slice().reverse().map(l => `<div>${escHtml(l)}</div>`).join('')}
          </div>`;
      }
      body.innerHTML = html;
      const lp = body.querySelector('#pt-leave'); if (lp) lp.onclick = () => { mp.leaveParty(); openModal('tribe'); };
      body.querySelectorAll('[data-invp]').forEach(b => b.onclick = () => {
        const pid = b.dataset.invp, r = mp.inviteToParty(pid, state.peers[pid], state);
        toast(r.msg, r.ok ? 'good' : 'bad'); openModal('tribe');
      });
      body.querySelectorAll('[data-trdp]').forEach(b => b.onclick = () => inviteTrade(b.dataset.trdp, state.peers[b.dataset.trdp]));
      const tc = body.querySelector('#tr-create');
      if (tc) tc.onclick = () => {
        const r = mp.createTribe(state, body.querySelector('#tr-name').value, body.querySelector('#tr-tag').value, logChat, toast);
        toast(r.msg, r.ok ? 'good' : 'bad'); saveGame(true); openModal('tribe');
      };
      const tj = body.querySelector('#tr-join');
      if (tj) tj.onclick = () => {
        const r = mp.joinTribeByCode(body.querySelector('#tr-join-code').value, state, logChat, toast);
        if (r && r.ok) toast(`⏳ Đang kết nối Bộ Lạc [${r.code}]...`, 'info');
        openModal('tribe');
      };
      const tCopy = body.querySelector('#tr-copy-code');
      if (tCopy && state.tribe && state.tribe.inviteCode) tCopy.onclick = () => {
        try { navigator.clipboard && navigator.clipboard.writeText(state.tribe.inviteCode); } catch (e) {}
        toast(`📋 Mã mời Bộ Lạc: ${state.tribe.inviteCode}`, 'good');
      };
      const tRec = body.querySelector('#tr-reconnect');
      if (tRec) tRec.onclick = () => { mp.autoConnectTribe(state, logChat, toast); openModal('tribe'); };
      const tLeave = body.querySelector('#tr-leave');
      if (tLeave) tLeave.onclick = () => {
        if (confirm('Bạn chắc chắn muốn rời Bộ Lạc này?')) { mp.leaveTribe(state, logChat, toast); saveGame(true); openModal('tribe'); }
      };
      const trRole = body.querySelector('#tr-role');
      if (trRole) trRole.onclick = () => { mp.cycleMemberRole(state, state.player.name); saveGame(true); openModal('tribe'); };
      const dw = body.querySelector('#tr-dep-wood');
      if (dw) dw.onclick = () => {
        if ((state.inv.wood || 0) >= 5) { state.inv.wood -= 5; state.tribe.storage.wood = (state.tribe.storage.wood || 0) + 5; mp.addTribeLog(state, `${state.player.name} góp 5 Gỗ vào rương chung.`); saveGame(true); openModal('tribe'); }
        else toast('Không đủ 5 Gỗ!', 'bad');
      };
      const ds = body.querySelector('#tr-dep-stone');
      if (ds) ds.onclick = () => {
        if ((state.inv.stone || 0) >= 5) { state.inv.stone -= 5; state.tribe.storage.stone = (state.tribe.storage.stone || 0) + 5; mp.addTribeLog(state, `${state.player.name} góp 5 Đá vào rương chung.`); saveGame(true); openModal('tribe'); }
        else toast('Không đủ 5 Đá!', 'bad');
      };
    } else if (type === 'trade') {
      const tr = window.KNG.MP.trade;
      if (!tr) { closeModal(); return; }
      title.textContent = `🤝 Giao Dịch An Toàn P2P — với ${tr.peerName}`;
      const slotLabel = (sl) => {
        if (!sl) return '<small style="color:#6f7d99">Trống</small>';
        if (sl.kind === 'item') { const it = window.KNG.ITEMS[sl.id] || { icon: '📦', name: sl.id }; return `${hdIcon(sl.id, it.icon, 22)} ${escHtml(it.name)}<br><b>x${sl.qty}</b>`; }
        if (sl.kind === 'weapon') { const w = window.KNG.WEAPONS.find(x => x.id === sl.id) || { icon: '⚔', name: sl.id }; return `${hdIcon(sl.id, w.icon, 22, sl.rarity)} ${escHtml(w.name)}<br><small>+${(sl.enh && sl.enh.lv) || 0} [${escHtml(sl.rarity || 'common')}]</small>`; }
        if (sl.kind === 'armor') { const a = window.KNG.ARMORS.find(x => x.id === sl.id) || { icon: '🛡', name: sl.id }; return `${hdIcon(sl.id, a.icon, 22, sl.rarity)} ${escHtml(a.name)}<br><small>+${(sl.enh && sl.enh.lv) || 0} [${escHtml(sl.rarity || 'common')}]</small>`; }
        if (sl.kind === 'pet' && sl.pet) return `🔮 ${escHtml(sl.pet.name)}<br><small>Lv.${sl.pet.lv}</small>`;
        if (sl.kind === 'egg' && sl.egg) { const spE = window.KNG.CREATURE_MAP[sl.egg.creatureId] || {}; return `🥚 Trứng ${escHtml(spE.name || sl.egg.creatureId)}<br><small>Lv.${sl.egg.eggLevel || 1}</small>`; }
        return '—';
      };
      const renderSlots = (arr, mine) => Array.from({ length: 6 }, (_, i) => {
        const sl = arr[i];
        return `<div class="trade-slot ${sl ? 'filled' : ''}" ${mine ? `data-tslot="${i}"` : ''}>${slotLabel(sl)}</div>`;
      }).join('');
      const bothLocked = tr.myLocked && tr.peerLocked;
      body.innerHTML = `<div class="trade-grid">
          <div class="trade-col ${tr.myLocked ? 'locked' : ''}">
            <div class="card-title">Bạn (${escHtml(state.player.name)}) ${tr.myLocked ? '🔒 ĐÃ KHÓA' : ''}</div>
            <div class="trade-slots">${renderSlots(tr.myOffer, true)}</div>
          </div>
          <div class="trade-col ${tr.peerLocked ? 'locked' : ''}">
            <div class="card-title">${escHtml(tr.peerName)} ${tr.peerLocked ? '🔒 ĐÃ KHÓA' : ''}</div>
            <div class="trade-slots">${renderSlots(tr.peerOffer, false)}</div>
          </div>
        </div>
        <div class="card-sub">Bước 1: Chọn đồ (bấm ô đã đặt để gỡ — đổi đồ tự hủy khóa cả 2 bên). Bước 2: Cả 2 cùng <b>[Khóa Vật Phẩm]</b> rồi bấm <b>[Xác Nhận Giao Dịch]</b>!</div>
        <div class="form-row" style="margin-top:8px">
          <button class="pixel-btn ${tr.myLocked ? 'green' : 'gold'}" id="tr-lock">${tr.myLocked ? '🔓 Bỏ Khóa' : '🔒 Khóa Vật Phẩm'}</button>
          <button class="pixel-btn cyan" id="tr-confirm" ${bothLocked ? '' : 'disabled'}>✅ Xác Nhận Giao Dịch</button>
          <button class="pixel-btn danger" id="tr-cancel">Hủy</button>
        </div>
        <h4>Chọn nhanh từ Túi Đồ (tối đa 6 ô)</h4>
        <div class="form-row">
          ${Object.entries(state.inv).filter(([, q]) => q > 0).slice(0, 12).map(([id, q]) => {
            const it = window.KNG.ITEMS[id] || { icon: '📦', name: id };
            return `<button class="pixel-btn" data-tadd="item:${escHtml(id)}">${hdIcon(id, it.icon, 16)} ${escHtml(it.name)} (${q})</button>`;
          }).join('')}
          ${state.ownedWeapons.filter(id => id !== 'fists').slice(0, 6).map(id => {
            const w = window.KNG.WEAPONS.find(x => x.id === id);
            return w ? `<button class="pixel-btn" data-tadd="weapon:${escHtml(id)}">${hdIcon(id, w.icon, 16)} ${escHtml(w.name)} +${getEnh('w:' + id).lv}</button>` : '';
          }).join('')}
          ${state.ownedArmors.slice(0, 4).map(id => {
            const a = window.KNG.ARMORS.find(x => x.id === id);
            return a ? `<button class="pixel-btn" data-tadd="armor:${escHtml(id)}">${hdIcon(id, a.icon, 16)} ${escHtml(a.name)} +${getEnh('a:' + id).lv}</button>` : '';
          }).join('')}
          ${state.pets.slice(0, 4).map(pt => `<button class="pixel-btn" data-tadd="pet:${escHtml(pt.uid)}">🔮 ${escHtml(pt.name)} Lv.${pt.lv}</button>`).join('')}
          ${(state.incubating || []).slice(0, 4).map((eg, ei) => { const spE = window.KNG.CREATURE_MAP[eg.creatureId] || {}; return `<button class="pixel-btn" data-tadd="egg:${ei}">🥚 ${escHtml(spE.name || eg.creatureId)} Lv.${eg.eggLevel || 1}</button>`; }).join('')}
        </div>`;
      const syncTrade = () => {
        tr.myLocked = false; tr.peerLocked = false;
        window.KNG.MP.sendToPeer(tr.peerId, { type: 'trade_update', offer: tr.myOffer });
        openModal('trade');
      };
      body.querySelectorAll('[data-tslot]').forEach(el => el.onclick = () => {
        const i = Number(el.dataset.tslot);
        if (tr.myOffer[i]) { tr.myOffer.splice(i, 1); syncTrade(); }
      });
      body.querySelectorAll('[data-tadd]').forEach(b => b.onclick = () => {
        if (tr.myOffer.length >= 6) { toast('Tối đa 6 ô mỗi bên!', 'bad'); return; }
        const [kind, id] = b.dataset.tadd.split(':');
        if (kind === 'item') tr.myOffer.push({ kind: 'item', id, qty: Math.min(5, state.inv[id] || 1) });
        else if (kind === 'weapon') {
          if (tr.myOffer.some(x => x.kind === 'weapon' && x.id === id)) return;
          tr.myOffer.push({ kind: 'weapon', id, rarity: (state.weaponRarities || {})[id] || 'common', enh: Object.assign({}, getEnh('w:' + id)) });
        } else if (kind === 'armor') {
          if (tr.myOffer.some(x => x.kind === 'armor' && x.id === id)) return;
          tr.myOffer.push({ kind: 'armor', id, rarity: (state.armorRarities || {})[id] || 'common', enh: Object.assign({}, getEnh('a:' + id)) });
        } else if (kind === 'pet') {
          const pet = state.pets.find(x => x.uid === id); if (!pet || tr.myOffer.some(x => x.kind === 'pet' && x.pet.uid === id)) return;
          tr.myOffer.push({ kind: 'pet', pet: JSON.parse(JSON.stringify(pet)) });
        } else if (kind === 'egg') {
          const ei = Number(id), eg = (state.incubating || [])[ei];
          if (!eg || tr.myOffer.some(x => x.kind === 'egg' && x.eggIdx === ei)) return;
          tr.myOffer.push({ kind: 'egg', eggIdx: ei, egg: JSON.parse(JSON.stringify(eg)) });
        }
        syncTrade();
      });
      body.querySelector('#tr-lock').onclick = () => {
        tr.myLocked = !tr.myLocked;
        window.KNG.MP.sendToPeer(tr.peerId, { type: 'trade_lock', locked: tr.myLocked });
        openModal('trade');
      };
      body.querySelector('#tr-confirm').onclick = () => {
        tr.myConfirmed = true;
        window.KNG.MP.sendToPeer(tr.peerId, { type: 'trade_confirm' });
        if (tr.peerConfirmed) executeTradeSwap();
        else toast('Đã xác nhận — chờ đối phương bấm Xác Nhận!', 'info');
      };
      body.querySelector('#tr-cancel').onclick = () => {
        window.KNG.MP.sendToPeer(tr.peerId, { type: 'trade_cancel' });
        window.KNG.MP.trade = null; closeModal();
      };
    } else if (type === 'settings') {
      const acc = window.KNG.Auth.current || { username: 'guest', isGuest: true };
      const aPrefs = window.KNG.Audio ? window.KNG.Audio.getPrefs() : { muted: false, masterVol: 0.9, sfxVol: 0.72, ambVol: 0.35 };
      const qLabel = { low: 'Thấp', medium: 'Trung', high: 'Cao (HD)' };
      const fpsMode = state.settings.fpsMode || (state.settings.fps30 ? '30' : 'max');
      const hudPct = Math.round(((state.settings.hudScale || 1.0)) * 100);
      title.textContent = `⚙ Cài Đặt & Cẩm Nang — v${GAME_VERSION}`;
      const tabBar = `<div class="settings-tabs">
        ${[['gfx','🖥 Đồ họa & HUD'],['audio','🔊 Âm thanh'],['ctrl','🎮 Điều khiển'],['acct','👤 Tài khoản & Save'],['guide','📖 Cẩm nang']].map(([id, lb]) =>
          `<button class="pixel-btn ${activeSettingsTab===id?'gold':''}" data-stab="${id}">${lb}</button>`).join('')}
      </div>`;
      let tabHtml = '';
      if (activeSettingsTab === 'gfx') {
        tabHtml = `
          <div class="stat-row"><span>Tốc độ khung hình (FPS)</span><button class="pixel-btn cyan" id="sf">${fpsMode==='max'?'Tối đa 120+ FPS':fpsMode==='60'?'60 FPS (Pin)':'30 FPS (Tiết kiệm)'}</button></div>
          <div class="stat-row"><span>Hiện bộ đếm FPS góc trên</span><button class="pixel-btn ${state.settings.showFps!==false?'green':''}" id="sfps">${state.settings.showFps!==false?'BẬT':'TẮT'}</button></div>
          <div class="stat-row"><span>Chất lượng hiệu ứng</span><button class="pixel-btn" id="sq">${qLabel[state.settings.quality]||'Cao (HD)'}</button></div>
          <div class="stat-row"><span>Rung màn hình khi đòn mạnh</span><button class="pixel-btn ${state.settings.screenShake!==false?'green':''}" id="sshk">${state.settings.screenShake!==false?'BẬT':'TẮT'}</button></div>
          <div class="stat-row"><span>Rung bước chân quái khổng lồ</span><button class="pixel-btn ${state.settings.giantStepShake!==false?'green':''}" id="sgiants">${state.settings.giantStepShake!==false?'BẬT':'TẮT'}</button></div>
          <div class="stat-row"><span>Kích thước nút Mobile (${hudPct}%)</span><input type="range" id="shud" min="80" max="120" value="${hudPct}"></div>
          <div class="stat-row"><span>Toàn màn hình &amp; Xoay ngang</span><button class="pixel-btn gold" id="sfs">⛶ Toàn Màn Hình</button></div>
          <div class="stat-row"><span>Hiện Joystick cảm ứng trên PC</span><button class="pixel-btn" id="sj">Bật/Tắt</button></div>`;
      } else if (activeSettingsTab === 'audio') {
        tabHtml = `
          <div class="stat-row"><span>Tắt / Bật nhanh Âm Thanh</span><button class="pixel-btn ${!aPrefs.muted?'green':'danger'}" id="sa-mute">${aPrefs.muted?'🔇 ĐÃ TẮT':'🔊 ĐANG BẬT'}</button></div>
          <div class="stat-row"><span>Âm lượng Tổng (${Math.round(aPrefs.masterVol*100)}%)</span><input type="range" id="sa-master" min="0" max="100" value="${Math.round(aPrefs.masterVol*100)}"></div>
          <div class="stat-row"><span>Hiệu ứng Chiến đấu / Tiếng thú (${Math.round(aPrefs.sfxVol*100)}%)</span><input type="range" id="sa-sfx" min="0" max="100" value="${Math.round(aPrefs.sfxVol*100)}"></div>
          <div class="stat-row"><span>Môi trường / Nhạc nền (${Math.round(aPrefs.ambVol*100)}%)</span><input type="range" id="sa-amb" min="0" max="100" value="${Math.round(aPrefs.ambVol*100)}"></div>`;
      } else if (activeSettingsTab === 'ctrl') {
        const kbLabels = [
          ['up','Đi lên'],['down','Đi xuống'],['left','Đi trái'],['right','Đi phải'],
          ['sprint','Chạy nhanh'],['sit','Ngồi rình mồi'],['dash','Lướt né'],['fly','Bay / Đáp'],
          ['dive','Lặn / Nổi'],['interact','Tương tác / Cưỡi'],['skillQ','Kỹ năng Tướng'],['mountSkill','Chiêu Thú'],
          ['grab','Quắp thú nhỏ'],['ammo','Đổi đạn'],['spyglass','Ống nhòm'],['bag','Túi đồ'],
          ['tech','Học thức'],['tribe','Bộ lạc'],['map','Bản đồ']
        ];
        tabHtml = `
          <div class="stat-row"><span>Cảm ứng Mobile: Joystick</span><button class="pixel-btn cyan" id="sjoy">${state.settings.dynamicJoy?'Động (theo tay)':'Cố định góc trái'}</button></div>
          <div class="stat-row"><span>Hỗ trợ khóa mục tiêu (Auto-Aim Assist)</span><button class="pixel-btn ${state.settings.autoAim!==false?'green':''}" id="saim">${state.settings.autoAim!==false?'BẬT':'TẮT'}</button></div>
          <div class="stat-row"><span>Chạm đúp để đánh/đào (Double-Tap)</span><button class="pixel-btn ${state.settings.doubleTapAttack!==false?'green':''}" id="sdbltap">${state.settings.doubleTapAttack!==false?'BẬT':'TẮT'}</button></div>
          <div class="card-title" style="margin:6px 0 4px;display:flex;justify-content:space-between;align-items:center">
            <span>⌨ Đổi Phím PC (bấm rồi nhấn phím mới)</span>
            <button class="pixel-btn danger" id="kb-reset" style="font-size:10px">↺ Mặc định</button>
          </div>
          <div class="keybind-grid">${kbLabels.map(([k, lb]) =>
            `<div class="keybind-row"><span>${lb}</span><button class="pixel-btn keybind-btn ${listeningBindKey===k?'listening':''}" data-kb="${k}">${listeningBindKey===k?'Nhấn phím...':fmtKey(getBind(k))}</button></div>`).join('')}</div>`;
      } else if (activeSettingsTab === 'acct') {
        tabHtml = `<div class="card active" style="margin-bottom:8px">
            <div class="card-title">👤 Tài Khoản: ${acc.isGM ? '[GM] ' : ''}${escHtml(acc.username)} ${acc.isGuest ? '(Khách Offline)' : ''}</div>
            <div class="card-sub">${acc.email ? `Email: ${escHtml(acc.email)}${acc.recoveryPin ? ` • Mã khôi phục 6 số: <b>${escHtml(acc.recoveryPin)}</b>` : ''}` : 'Chưa liên kết Email — có thể nâng cấp giữ nguyên dữ liệu Save.'}</div>
            ${acc.isGuest ? `<div class="form-row" style="margin-top:6px">
              <input id="up-u" placeholder="Tên TK mới"><input id="up-p" type="password" placeholder="Mật khẩu"><input id="up-e" type="email" placeholder="Email">
              <button class="pixel-btn gold" id="up-go">Liên kết &amp; Nâng cấp</button></div>` : ''}
            <div class="form-row" style="margin-top:6px">
              <button class="pixel-btn cyan" id="btn-switch-world">🌍 Đổi Thế Giới / Về Menu</button>
              <button class="pixel-btn danger" id="btn-logout">🚪 Đăng xuất / Đổi tài khoản</button>
            </div>
          </div>
          <div class="card ${pwaInstalled?'active':''}" style="margin:6px 0">
            <div class="card-title">📲 Cài Đặt App Về Máy (Chơi Offline)</div>
            ${pwaInstalled
              ? '<div class="card-sub" style="color:var(--green)">✅ Đã cài App trên máy — mở chơi Offline toàn màn hình!</div>'
              : `<button class="pixel-btn green" id="btn-settings-install" style="margin-top:4px">📲 Tải Game Về Máy (Chơi Offline)</button>
                 <div class="card-sub" style="margin-top:4px">🍎 <b>iOS Safari:</b> Chia sẻ (⬆️) → <b>"Thêm vào MH chính"</b>.</div>`}
          </div>
          <div class="form-row" style="margin-top:8px"><button class="pixel-btn green" id="ss">💾 Lưu Ngay</button><button class="pixel-btn cyan" id="se">📤 Xuất .json</button><label class="pixel-btn">📥 Nhập .json <input id="si" type="file" accept=".json,application/json,text/plain" style="display:none"></label><button class="pixel-btn gold" id="btn-hud-editor">🎛️ Chỉnh HUD</button></div>`;
      } else {
        tabHtml = `<div class="card" style="margin-bottom:6px"><div class="card-title">🌍 1. Thế Giới 30 Khu, Bản Đồ Tương Tác &amp; Quản Lý</div><div class="card-sub">Thế giới gồm <b>30 khu vực</b> (22 khu mặt đất + 8 hang động) và <b>${(window.KNG.CREATURES ? window.KNG.CREATURES.length + Object.keys(window.KNG.BOSSES || {}).length : 67)} loài sinh vật</b> kèm <b>5 Siêu Boss</b>. Chạm trực tiếp vào <b>Minimap</b> (ĐT/PC) hoặc nhấn <b>M</b> (PC) để mở Bản Đồ Thế Giới Tương Tác. Trong màn hình Quản Lý Thế Giới, bạn có thể tùy chỉnh đầy đủ thuộc tính hoạt động (EXP, Thu hoạch, Thuần hóa, Ấp/Lớn, Sát thương, Trần cấp quái 150–500, Đói/Thể lực, Giữ đồ khi chết, Thời tiết, Sự kiện Thế Giới, Hồi sinh tức thì) và chọn <b>1 trong 4 Tướng</b> khởi đầu.</div></div>
          <div class="card" style="margin-bottom:6px"><div class="card-title">🛡️ 2. Giáp Rời 5 Mảnh &amp; Thao Tác Gọn Trên Điện Thoại</div><div class="card-sub">Chế tạo và mặc đủ <b>5 mảnh giáp rời</b> (Nón, Áo, Quần, Găng Tay, Giày) để cộng dồn đầy đủ chỉ số và nhận thưởng <b>+15% tổng giáp &amp; kháng nhiệt</b> khi đủ bộ 5/5. Trong Túi Đồ, Rương và Chế Tạo, bấm nút <b>✕</b> góc trên phải bảng chi tiết vật phẩm (hoặc chạm lại chính ô đang chọn) để thu gọn nhanh.</div></div>
          <div class="card" style="margin-bottom:6px"><div class="card-title">🦖 3. Thuần Hóa, Bola Tụ Lực &amp; Nuôi Thú Non</div><div class="card-sub">• <b>Thuốc Gây Mê</b> mở sớm ngay từ nhánh Ống Thổi Mê; <b>Kibble Thường</b> mở từ Lv.20, <b>Yên Bay</b> từ Lv.34.<br>• <b>Bola &amp; Lưới Trói:</b> Cầm trên tay và nhấn giữ nút Đánh để tụ lực ném xa <b>260px → 560px</b> (Boss miễn nhiễm).<br>• <b>Con Non &amp; Độ Gắn Kết:</b> Nhận nuôi con non mồ côi miễn phí hoặc cho ăn khi cha/mẹ còn sống. Thú non lớn trong <b>3 / 5 / 8 phút</b> theo cỡ với <b>2 / 3 / 4 đợt chăm sóc</b> để đạt <b>100% Độ Gắn Kết (Imprint)</b>.<br>• Bấm nút <b>📣</b> trên HUD để mở thanh Còi Chỉ Huy đàn thú.</div></div>
          <div class="card" style="margin-bottom:6px"><div class="card-title">🔥 4. Chiến Đấu, 6 Loại DoT, Đội Hình 20 Thú &amp; 5 Siêu Boss</div><div class="card-sub">Cháy, Độc, Xuất huyết, Tê cóng, Axit phá giáp, Điện giật. Khi ngừng nhận sát thương đủ <b>6 giây</b> nhân vật và thú sẽ tự hồi máu. Triển khai tối đa <b>20 thú</b> cùng ra trận với kỹ năng đặc biệt theo loài &amp; hiệu ứng bầy đàn/đội hình giáp trụ. Khi ấp trứng tại <b>Lò Ấp Sinh Học</b> có thể bơm <b>🧬 Tinh Chất Đột Biến</b> để cộng dồn đột biến chỉ số.</div></div>
          <div class="card"><div class="card-title">🎮 5. Điều Khiển Song Song (ĐT &amp; PC) &amp; Chơi Chung</div><div class="card-sub">• <b>📱 ĐT:</b> Joystick trái (kéo sát rìa chạy nhanh), cụm nút phải (Đánh, Kỹ năng, Lướt, Tương tác), chạm Minimap mở bản đồ.<br>• <b>💻 PC:</b> <code>WASD</code> di chuyển, <code>Shift</code> chạy, <code>E</code> tương tác, <code>Q</code> kỹ năng tướng, <code>M</code> bản đồ, <code>I</code> túi đồ, <code>C</code> nhân vật, <code>F</code> bay/kho thú, <code>T</code> chuyển cả ô.<br>• <b>Doanh Trại &amp; Bộ Lạc:</b> 13 công trình bố trí thoáng quanh Lửa Trại Chính. Mở <b>Bộ Lạc (L)</b> để tạo hoặc nhập mã phòng 6 ký tự chơi chung và giao dịch P2P 2 bước.</div></div>`;
      }
      body.innerHTML = tabBar + `<div class="form-row" style="margin-bottom:6px"><button class="pixel-btn cyan" id="set-go-tech">🧠 Học Thức (T)</button><button class="pixel-btn" id="set-go-menu">☰ Menu Mở Rộng</button></div>` + tabHtml + `<div class="settings-footer"><span><b>Phiên bản: v${GAME_VERSION}</b></span><button class="pixel-btn cyan" id="btn-check-update">🔄 Kiểm tra &amp; Tải bản cập nhật mới</button></div>`;
      const sTech = body.querySelector('#set-go-tech'); if (sTech) sTech.onclick = () => openModal('tech');
      const sMenu = body.querySelector('#set-go-menu'); if (sMenu) sMenu.onclick = () => openModal('menu');
      body.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { listeningBindKey = null; activeSettingsTab = b.dataset.stab; openModal('settings'); });
      const btnUpd = body.querySelector('#btn-check-update');
      if (btnUpd) btnUpd.onclick = async () => {
        saveGame(true);
        try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (_) {}
        toast('🔄 Đang xóa cache cũ & tải bản mới nhất...', 'good');
        setTimeout(() => location.reload(true), 450);
      };
      const sfEl = body.querySelector('#sf'); if (sfEl) sfEl.onclick = () => { const ord = ['max','60','30']; state.settings.fpsMode = ord[(ord.indexOf(fpsMode)+1)%3]; state.settings.fps30 = state.settings.fpsMode === '30'; saveGame(true); openModal('settings'); };
      const sfpsEl = body.querySelector('#sfps'); if (sfpsEl) sfpsEl.onclick = () => { state.settings.showFps = state.settings.showFps === false; saveGame(true); openModal('settings'); };
      const sqEl = body.querySelector('#sq'); if (sqEl) sqEl.onclick = () => { const ord = ['low','medium','high']; state.settings.quality = ord[(ord.indexOf(state.settings.quality)+1)%3]; saveGame(true); openModal('settings'); };
      const sshkEl = body.querySelector('#sshk'); if (sshkEl) sshkEl.onclick = () => { state.settings.screenShake = state.settings.screenShake === false; saveGame(true); openModal('settings'); };
      const sgsEl = body.querySelector('#sgiants'); if (sgsEl) sgsEl.onclick = () => { state.settings.giantStepShake = state.settings.giantStepShake === false; saveGiantStepPref(state.settings.giantStepShake); saveGame(true); openModal('settings'); };
      const shudEl = body.querySelector('#shud'); if (shudEl) shudEl.oninput = e => { state.settings.hudScale = Number(e.target.value) / 100; applyHudScale(); saveGame(true); };
      const sfsEl = body.querySelector('#sfs'); if (sfsEl) sfsEl.onclick = () => { try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); } catch(_){} };
      const sjEl = body.querySelector('#sj'); if (sjEl) sjEl.onclick = () => { document.body.classList.toggle('force-touch'); };
      const saM = body.querySelector('#sa-mute'); if (saM && window.KNG.Audio) saM.onclick = () => { const muted = window.KNG.Audio.toggleMute(); const hb = document.getElementById('btn-audio-mute'); if (hb) hb.textContent = muted ? '🔇' : '🔊'; openModal('settings'); };
      const saMas = body.querySelector('#sa-master'); if (saMas && window.KNG.Audio) saMas.oninput = e => window.KNG.Audio.setMasterVol(Number(e.target.value) / 100);
      const saSfx = body.querySelector('#sa-sfx'); if (saSfx && window.KNG.Audio) saSfx.oninput = e => window.KNG.Audio.setSfxVol(Number(e.target.value) / 100);
      const saAmb = body.querySelector('#sa-amb'); if (saAmb && window.KNG.Audio) saAmb.oninput = e => window.KNG.Audio.setAmbVol(Number(e.target.value) / 100);
      const sjoyEl = body.querySelector('#sjoy'); if (sjoyEl) sjoyEl.onclick = () => { state.settings.dynamicJoy = !state.settings.dynamicJoy; saveGame(true); openModal('settings'); };
      const saimEl = body.querySelector('#saim'); if (saimEl) saimEl.onclick = () => { state.settings.autoAim = state.settings.autoAim === false; saveGame(true); openModal('settings'); };
      const sdblEl = body.querySelector('#sdbltap'); if (sdblEl) sdblEl.onclick = () => { state.settings.doubleTapAttack = state.settings.doubleTapAttack === false; if (tapAim) tapAim.doubleTapAttackEnabled = state.settings.doubleTapAttack !== false; saveGame(true); openModal('settings'); };
      const kbRst = body.querySelector('#kb-reset'); if (kbRst) kbRst.onclick = () => { customKeybinds = Object.assign({}, DEFAULT_KEYBINDS); listeningBindKey = null; saveKeybinds(); toast('↺ Đã đặt lại toàn bộ phím mặc định!', 'good'); openModal('settings'); };
      body.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => { listeningBindKey = b.dataset.kb; openModal('settings'); });
      const ug = body.querySelector('#up-go');
      if (ug) ug.onclick = () => {
        const res = window.KNG.Auth.upgradeGuest(body.querySelector('#up-u').value, body.querySelector('#up-p').value, body.querySelector('#up-e').value);
        toast(res.msg, res.ok ? 'good' : 'bad');
        if (res.ok) { SAVE_KEY = window.KNG.Auth.getSaveKey(res.account.username); state.player.name = res.account.username; saveGame(true); openModal('settings'); }
      };
      const bsw = body.querySelector('#btn-switch-world');
      if (bsw) bsw.onclick = () => {
        saveGame(true);
        try { if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('kng_launch_world_v200'); } catch (_) {}
        window.KNG.ActiveWorld = null;
        location.reload();
      };
      const bl = body.querySelector('#btn-logout'); if (bl) bl.onclick = () => { saveGame(true); window.KNG.Auth.logout(); location.reload(); };
      const btnInst = body.querySelector('#btn-settings-install'); if (btnInst) btnInst.onclick = triggerPwaInstall;
      const btnHe = body.querySelector('#btn-hud-editor'); if (btnHe && _u143 && _u143.HudLayoutEditor) btnHe.onclick = () => { closeModal(); _u143.HudLayoutEditor.toggleEditor(); };
      const ssEl = body.querySelector('#ss'); if (ssEl) ssEl.onclick = () => saveGame(false);
      const seEl = body.querySelector('#se'); if (seEl) seEl.onclick = () => {
        saveGame(true);
        const raw = localStorage.getItem(SAVE_KEY) || '{}';
        const ok = _c141 && _c141.downloadJsonFile ? _c141.downloadJsonFile('ky-nguyen-hoang-da-save.json', raw) : false;
        toast(ok ? '📤 Đã tải xuống file Save .json!' : 'Đã sao chép dữ liệu Save (nếu tải bị chặn).', ok ? 'good' : 'info');
      };
      const siEl = body.querySelector('#si'); if (siEl) siEl.onchange = (e) => {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onerror = () => { toast('Không thể đọc file Save đã chọn!', 'bad'); e.target.value = ''; };
        rd.onload = () => {
          e.target.value = '';
          const check = _c141 && _c141.parseAndValidateSaveJson
            ? _c141.parseAndValidateSaveJson(String(rd.result || ''))
            : (() => { try { const d = JSON.parse(String(rd.result || '')); return { ok: true, normalizedJson: JSON.stringify(d) }; } catch (err) { return { ok: false, error: 'File JSON lỗi!' }; } })();
          if (!check.ok) { toast('❌ ' + check.error, 'bad'); return; }
          try {
            localStorage.setItem(SAVE_KEY, check.normalizedJson);
            toast('✅ Đã nhập Save hợp lệ! Đang tải lại...', 'good');
            setTimeout(() => location.reload(), 450);
          } catch (err) {
            toast('Lỗi ghi bộ nhớ trình duyệt (có thể đầy dung lượng).', 'bad');
          }
        };
        rd.readAsText(f);
      };
    } else if (type === 'admin') {
      if (!state.isAdmin) { toast('⛔ Chỉ tài khoản Admin [GM] mới có quyền mở!', 'bad'); closeModal(); return; }
      title.textContent = '👑 Bảng Quyền GM — Quản Trị Toàn Năng (F9)';
      const tabs = `<div class="tech-tabs">
        <button class="pixel-btn ${gmTab==='player'?'gold':''}" data-gmt="player">🛡 Nhân vật &amp; Kho</button>
        <button class="pixel-btn ${gmTab==='spawn'?'gold':''}" data-gmt="spawn">🦖 Triệu hồi &amp; Test Thú</button>
        <button class="pixel-btn ${gmTab==='world'?'gold':''}" data-gmt="world">🗺 Bản đồ &amp; Trại</button>
      </div>`;
      let content = '';
      if (gmTab === 'player') {
        const allItemOpts = [
          ...Object.entries(window.KNG.ITEMS || {}).map(([id, it]) => `<option value="i:${id}">${it.icon || '📦'} ${it.name}</option>`),
          ...(window.KNG.WEAPONS || []).map(w => `<option value="w:${w.id}">${w.icon || '⚔'} [VK] ${w.name}</option>`),
          ...(window.KNG.ARMORS || []).map(a => `<option value="a:${a.id}">${a.icon || '🛡'} [Giáp] ${a.name}</option>`)
        ].join('');
        content = `<div class="form-row">
          <button class="pixel-btn ${state.gmGodMode?'green':''}" id="gm-god">${state.gmGodMode?'✅':'⬜'} Bất Tử (God Mode)</button>
          <button class="pixel-btn ${state.gmSpeed3x?'green':''}" id="gm-spd">${state.gmSpeed3x?'✅':'⬜'} Siêu Tốc x3</button>
          <button class="pixel-btn ${state.gmOneHit?'danger':''}" id="gm-1h">${state.gmOneHit?'✅':'⬜'} 1-Hit Kill</button>
          <button class="pixel-btn ${state.gmOneTorpor?'cyan':''}" id="gm-1t">${state.gmOneTorpor?'✅':'⬜'} 1-Hit Max Torpor/EMP</button>
          <button class="pixel-btn ${state.gmInstantCraft?'gold':''}" id="gm-ic">${state.gmInstantCraft?'✅':'⬜'} ⚡ Chế/Rèn Tức Thì (0.1s)</button>
        </div>
        <div class="form-row" style="margin-top:6px">
          <button class="pixel-btn gold" id="gm-lv50">+50 Lv (+Điểm)</button>
          <button class="pixel-btn gold" id="gm-lvmax">Max Lv.${getPlayerMaxLevel()}</button>
          <button class="pixel-btn cyan" id="gm-techall">Mở 100% Học Thức</button>
          <button class="pixel-btn green" id="gm-vip">Gói Tài Nguyên VIP</button>
          <button class="pixel-btn gold" id="gm-enh15">✨ Đập VK đang cầm +15</button>
          <button class="pixel-btn gold" id="gm-boss-unlock">👑 Mở khóa 5 Đột Phá Boss (Lv.300) &amp; Nhận Full Set Thần Khí Boss</button>
        </div>
        <h4 style="margin:8px 0 4px">Chọn Lấy Mọi Vật Phẩm / Vũ Khí / Giáp</h4>
        <div class="form-row">
          <select id="gm-item-sel" style="flex:1">${allItemOpts}</select>
          <input id="gm-item-qty" type="number" min="1" max="999" value="10" style="width:68px">
          <button class="pixel-btn gold" id="gm-item-add">Nhận ngay</button>
        </div>`;
      } else if (gmTab === 'spawn') {
        const crOpts = [
          ...window.KNG.CREATURES.map(c => `<option value="c:${c.id}">${c.icon || '🦖'} ${c.name}</option>`),
          ...Object.values(window.KNG.BOSSES || {}).map(b => `<option value="b:${b.id}">👹 [BOSS] ${b.name}</option>`)
        ].join('');
        content = `<div class="form-row">
          <select id="gm-cr-sel" style="flex:1">${crOpts}</select>
          <input id="gm-cr-lv" type="number" min="1" max="360" value="50" style="width:68px" title="Level (1-360)">
        </div>
        <div class="form-row" style="margin-top:4px">
          <select id="gm-cr-gen"><option value="male">♂ Đực</option><option value="female">♀ Cái</option><option value="hermaphrodite">⚥ Lưỡng tính</option><option value="none">⚙ Vô tính</option></select>
          <select id="gm-cr-var"><option value="none">Thường</option><option value="fire">🔥 Hỏa</option><option value="ice">❄️ Băng</option><option value="lightning">⚡ Lôi</option><option value="poison">☣️ Độc</option><option value="elite">★ Tinh Anh</option></select>
          <label style="font-size:11px"><input type="checkbox" id="gm-cr-baby"> Con non</label>
          <label style="font-size:11px"><input type="checkbox" id="gm-cr-tame"> Thuần Hóa Sẵn (+Yên)</label>
          <button class="pixel-btn gold" id="gm-cr-go">Spawn trước mặt</button>
        </div>
        <h4 style="margin:8px 0 4px">Tác Động Nhanh Lên Thú Gần Nhất</h4>
        <div class="form-row">
          <button class="pixel-btn cyan" id="gm-t-ko">💤 Làm Xỉu Ngay</button>
          <button class="pixel-btn" id="gm-t-wake">☀ Tỉnh Dậy</button>
          <button class="pixel-btn green" id="gm-t-tame">💚 Thuần Hóa 100%</button>
          <button class="pixel-btn gold" id="gm-t-pts">⬆️ +100 Điểm Thú</button>
          <button class="pixel-btn danger" id="gm-t-kill">💀 Tiêu Diệt</button>
        </div>
        <h4 style="margin:8px 0 4px">Test Nhanh Sinh Sản &amp; Ấp Trứng</h4>
        <div class="form-row">
          <button class="pixel-btn gold" id="gm-egg-lay">🥚 Đẻ Trứng Ngay</button>
          <button class="pixel-btn cyan" id="gm-egg-hatch">🐣 Ấp Nở Tức Thì</button>
          <button class="pixel-btn green" id="gm-mate-reset">💕 Xóa Hồi Chiêu Phối</button>
        </div>`;
      } else {
        content = `<div class="form-row">
          <button class="pixel-btn gold" id="gm-campmax">🏰 Max Lv.10 Doanh Trại</button>
          <button class="pixel-btn cyan" id="gm-daynight">${state.isNight?'☀ Chuyển Ban Ngày':'🌙 Chuyển Ban Đêm'}</button>
          <select id="gm-weather">
            <option value="clear" ${state.weather==='clear'?'selected':''}>☀ Trời quang</option>
            <option value="rain" ${state.weather==='rain'?'selected':''}>🌧 Mưa</option>
            <option value="storm" ${state.weather==='storm'?'selected':''}>⛈ Bão sấm sét</option>
            <option value="blizzard" ${state.weather==='blizzard'?'selected':''}>❄️ Bão tuyết</option>
            <option value="toxic_fog" ${state.weather==='toxic_fog'?'selected':''}>☣ Sương độc</option>
          </select>
          <button class="pixel-btn cyan" id="gm-dive-tp">🤿 Đáy Biển Sâu</button>
        </div>
        <h4 style="margin:8px 0 4px">Dịch Chuyển Tức Thời (30 Khu: Doanh Trại + 21 Khu Mặt Đất + 8 Hang)</h4>
        <div class="form-row">${Object.values(window.KNG.ZONES).map(z => `<button class="pixel-btn" data-tp="${z.id}">${z.isCave?'🕳 ':''}${z.name}</button>`).join('')}</div>`;
      }
      body.innerHTML = tabs + content;
      body.querySelectorAll('[data-gmt]').forEach(b => b.onclick = () => { gmTab = b.dataset.gmt; openModal('admin'); });
      if (gmTab === 'player') {
        body.querySelector('#gm-god').onclick = () => {
          state.gmGodMode = !state.gmGodMode;
          if (state.gmGodMode) cleansePlayerStatuses({ refill: true, shield: 1.5 });
          toast(`God Mode: ${state.gmGodMode?'BẬT (Đã xóa DoT & đầy HP)':'TẮT'}`, 'good');
          openModal('admin');
        };
        body.querySelector('#gm-spd').onclick = () => { state.gmSpeed3x = !state.gmSpeed3x; toast(`Siêu tốc x3: ${state.gmSpeed3x?'BẬT':'TẮT'}`, 'good'); openModal('admin'); };
        body.querySelector('#gm-1h').onclick = () => { state.gmOneHit = !state.gmOneHit; toast(`1-Hit Kill: ${state.gmOneHit?'BẬT':'TẮT'}`, 'good'); openModal('admin'); };
        body.querySelector('#gm-1t').onclick = () => { state.gmOneTorpor = !state.gmOneTorpor; toast(`1-Hit Max Torpor/EMP: ${state.gmOneTorpor?'BẬT':'TẮT'}`, 'good'); openModal('admin'); };
        body.querySelector('#gm-ic').onclick = () => { state.gmInstantCraft = !state.gmInstantCraft; toast(`⚡ Chế/Rèn Tức Thì (0.1s): ${state.gmInstantCraft?'BẬT':'TẮT'}`, 'good'); saveGame(true); openModal('admin'); };
        body.querySelector('#gm-lv50').onclick = () => {
          const cap = getPlayerMaxLevel();
          const add = Math.min(50, Math.max(0, cap - state.player.lv));
          state.player.lv += add; state.player.statPts += add * 3; state.player.techPts += add;
          toast(`+${add} Lv (+${add*3} điểm tiềm năng, +${add} Học Thức)!`, 'good'); saveGame(true); updateHUD();
        };
        body.querySelector('#gm-lvmax').onclick = () => {
          const cap = getPlayerMaxLevel();
          const add = Math.max(0, cap - state.player.lv);
          state.player.lv = cap; state.player.statPts += add * 3; state.player.techPts += add;
          toast(`Đã đạt Max Lv.${cap}!`, 'good'); saveGame(true); updateHUD();
        };
        body.querySelector('#gm-boss-unlock').onclick = () => {
          state.player.defeatedBosses = BOSS_ORDER.slice();
          BOSS_ORDER.forEach(bid => {
            const bi = BOSS_TEK_MAP[bid];
            if (bi && !state.unlockedTech.includes(bi.tek)) state.unlockedTech.push(bi.tek);
          });
          ['boss_arachne_bow','boss_wendigo_scythe','boss_ignis_cannon','boss_ignis_blade','boss_leviathan_trident','boss_aether_railgun'].forEach(wid => {
            if (!state.ownedWeapons.includes(wid)) state.ownedWeapons.push(wid);
          });
          ['armor_arachne','armor_wendigo','armor_leviathan','armor_aether'].forEach(aid => {
            if (!state.ownedArmors.includes(aid)) state.ownedArmors.push(aid);
          });
          addItem('super_emp_cell', 20);
          addItem('mindwipe_tonic', 5);
          showAscensionBanner(`👑 ĐỘT PHÁ TOÀN PHẦN! Lv.Max ➜ <b>300</b><br><span style="font-size:12px;color:#fff">Đã nhận Full 6 Vũ Khí + 4 Giáp Huyền Thoại Boss + 20 Pin Siêu EMP</span>`);
          toast('👑 Đã mở khóa 5 Đột Phá Boss (Lv.300) & cấp Full Set Thần Khí Boss!', 'good');
          saveGame(true); updateHUD(); openModal('admin');
        };
        body.querySelector('#gm-techall').onclick = () => {
          state.unlockedTech = (window.KNG.TECH_NODES || []).map(n => n.id);
          toast('Đã mở khóa 100% Cây Học Thức!', 'good'); saveGame(true);
        };
        body.querySelector('#gm-vip').onclick = () => {
          ['wood','stone','iron_ingot','hide','bone','feather','chitin','alloy','tech_scrap','energy_core','element_crystal','capsule','narcotic','cooked_meat','prime_meat','kibble','spyglass','grappling_hook','hacker_tool','smoke_bomb','ammo','tranq_dart','emp_cell','plasma_cell','acid_flask','saddle_land','saddle_water','saddle_air','saddle_quantum','black_pearl','granite','boss_tribute'].forEach(k => addItem(k, 50));
          window.KNG.ANCIENT_SEALS.forEach(s => addItem(s.id, 3));
          state.player.gold += 50000;
          toast('🎁 Đã nhận Gói Tài Nguyên VIP + 50,000G!', 'good'); saveGame(true);
        };
        body.querySelector('#gm-enh15').onclick = () => {
          if (!state.player.weaponId || state.player.weaponId === 'fists') {
            toast('Không thể cường hóa Tay Không! Hãy cầm một vũ khí hợp lệ.', 'bad'); return;
          }
          const en = getEnh('w:' + state.player.weaponId); en.lv = 15;
          toast(`✨ Đã cường hóa ${getWeapon().name} lên +15!`, 'good'); saveGame(true);
        };
        body.querySelector('#gm-item-add').onclick = () => {
          const val = body.querySelector('#gm-item-sel').value;
          const qty = Math.max(1, parseInt(body.querySelector('#gm-item-qty').value, 10) || 1);
          const [kind, id] = val.split(':');
          if (kind === 'i') addItem(id, qty);
          else if (kind === 'w') { if (!state.ownedWeapons.includes(id)) state.ownedWeapons.push(id); state.player.weaponId = id; }
          else if (kind === 'a') { if (!state.ownedArmors.includes(id)) state.ownedArmors.push(id); state.player.armorId = id; recalcStats(); }
          toast(`Đã cấp ${id} (x${qty})!`, 'good'); saveGame(true); updateHUD();
        };
      } else if (gmTab === 'spawn') {
        const findNearWild = () => {
          let best = null, bd = 480;
          (state.entities || []).forEach(e => { if (!e.dead) { const d = Math.hypot(e.x - state.player.x, e.y - state.player.y); if (d < bd) { bd = d; best = e; } } });
          return best;
        };
        body.querySelector('#gm-cr-go').onclick = () => {
          const [kind, id] = body.querySelector('#gm-cr-sel').value.split(':');
          const lv = Math.max(1, Math.min(360, parseInt(body.querySelector('#gm-cr-lv').value, 10) || 50));
          const gender = body.querySelector('#gm-cr-gen').value;
          const variant = body.querySelector('#gm-cr-var').value;
          const isBaby = body.querySelector('#gm-cr-baby').checked;
          const tamed = body.querySelector('#gm-cr-tame').checked;
          if (kind === 'b') { closeModal(); summonBoss(id); return; }
          const spec = window.KNG.CREATURE_MAP[id]; if (!spec) return;
          const zGm = window.KNG.ZONES[state.zoneId];
          const aqGmChk = validateAquaticDeploy(spec, zGm, state.player.x + (tamed ? 56 : 90), state.player.y + (tamed ? 12 : 0));
          if (!aqGmChk.ok) { toast(aqGmChk.msg, 'bad'); return; }
          const elem = ['fire','ice','lightning','poison'].includes(variant) ? variant : null;
          const isElite = variant === 'elite';
          if (tamed) {
            const pet = window.KNG.Taming.createPetRecord(spec, lv, elem, 1.0, { zoneId: state.zoneId, gender });
            pet.saddle = true; pet.x = state.player.x + 56; pet.y = state.player.y + 12; pet.anchorX = pet.x; pet.anchorY = pet.y;
            state.pets.push(pet); state.activePet = pet;
            toast(`✅ Đã tạo thú thuần hóa ${pet.name} [Lv.${lv}] (+Yên)!`, 'good');
            saveGame(true); closeModal(); return;
          }
          const mult = (1 + (lv - 1) * 0.045) * (elem ? 1.5 : 1) * (isElite ? 2.5 : 1) * (isBaby ? 0.65 : 1);
          const maxHp = Math.max(30, Math.round(spec.hp * mult));
          const ent = {
            id: 'gm_' + Date.now() + '_' + Math.floor(Math.random() * 999), spec, creatureId: spec.id,
            name: (isElite ? '★ ' : '') + (elem ? window.KNG.ELEMENTS[elem].name + ' ' : '') + spec.name,
            habitat: spec.habitat, mecha: !!spec.mecha, element: elem, isBaby, isElite, gender, mateBoost: false,
            temperament: isElite ? 'apex_relentless' : (window.KNG.getTemperament ? window.KNG.getTemperament(spec) : 'predator_smart'),
            lv, hp: maxHp, maxHp, maxTorpor: (typeof window.KNG.getCreatureMaxTorpor === 'function' ? window.KNG.getCreatureMaxTorpor(spec, lv) : (100 + Math.round(lv * 1.2))), atk: Math.round(spec.atk * mult), spd: spec.spd,
            x: state.player.x + 90, y: state.player.y, prevX: state.player.x + 90, prevY: state.player.y,
            faceX: -1, dir: 'left', seed: Math.random() * 6, scale: isBaby ? 0.72 : (isElite ? 1.35 : 1.0),
            torpor: 0, emp: 0, sleeping: false, hackable: false, tameProg: 0, tameEff: 100,
            hitFlash: 0, lungeT: 0, lungeAng: 0, roarT: 0, eatT: 0, intimidated: 0, statusEffects: {},
            damageContributors: {}, provoked: 0, fleeTimer: 0, trapped: 0, atkCd: 0, wanderT: 1, wx: 0, wy: 0, dead: false
          };
          state.entities.push(ent);
          toast(`🦖 Đã triệu hồi ${ent.name} [Lv.${lv}] trước mặt!`, 'good'); closeModal();
        };
        body.querySelector('#gm-t-ko').onclick = () => { const e = findNearWild(); if (e) { if (e.mecha) { e.emp = 100; e.hackable = true; } else { e.torpor = e.maxTorpor || 100; e.sleeping = true; if (_arkWS && _arkWS.getTorporWakeupSeconds) e.wakeupSec = _arkWS.getTorporWakeupSeconds(e); } clearSleepCombatState(e); dropTargetsOnEntity(e); toast(`💤 Đã làm xỉu ${e.name}!`, 'good'); } else toast('Không có quái gần!', 'info'); };
        body.querySelector('#gm-t-wake').onclick = () => { const e = findNearWild(); if (e) { e.torpor = 0; e.sleeping = false; e.wakeupSec = 0; e.emp = 0; e.hackable = false; toast(`☀ Đã đánh thức ${e.name}!`, 'info'); } };
        body.querySelector('#gm-t-tame').onclick = () => { const e = findNearWild(); if (e) { e.dead = true; addTamedPet(e.spec, e.lv, e.element, 'GM Thuần Hóa', 1.0, false, { gender: e.gender }); } else toast('Không có quái gần!', 'info'); };
        body.querySelector('#gm-t-pts').onclick = () => { if (state.activePet) { state.activePet.pendingPts = (state.activePet.pendingPts || 0) + 100; toast(`⬆️ ${state.activePet.name} +100 điểm chờ!`, 'good'); saveGame(true); } else toast('Chưa chọn thú cưng!', 'info'); };
        body.querySelector('#gm-t-kill').onclick = () => { const e = findNearWild(); if (e) { damageEntity(e, e.maxHp + 99999, { attackerId: 'player' }); toast(`💀 Đã hạ ${e.name}!`, 'good'); } };
        body.querySelector('#gm-egg-lay').onclick = () => {
          const sp = (state.activePet && window.KNG.CREATURE_MAP[state.activePet.creatureId]) || window.KNG.CREATURE_MAP.dodo;
          const itemId = window.KNG.Taming.getEggItemId(sp);
          state.eggs.push({ zoneId: state.zoneId, creatureId: sp.id, fertilized: false, itemId, x: state.player.x + 28, y: state.player.y + 18, color: sp.accent || '#e6dfd0', expiresAt: Date.now() + 360000 });
          state.eggs.push({ zoneId: state.zoneId, creatureId: sp.id, fertilized: true, eggLevel: (state.activePet && state.activePet.lv) || 50, x: state.player.x - 28, y: state.player.y + 18, color: sp.accent || '#ffe4a8', expiresAt: Date.now() + 360000 });
          toast(`🥚 Đã đẻ 1 Trứng Thường & 1 Trứng Đã Thụ Tinh ${sp.name}!`, 'good'); closeModal();
        };
        body.querySelector('#gm-egg-hatch').onclick = () => {
          const now = Date.now();
          (state.incubating || []).forEach(eg => { eg.endsAt = now - 1000; });
          toast(`🐣 Đã rút ngắn thời gian ấp (${(state.incubating || []).length} trứng sẵn sàng nở)!`, 'good');
        };
        body.querySelector('#gm-mate-reset').onclick = () => {
          (state.pets || []).forEach(pt => { pt.mateCdUntil = 0; pt.breedCd = 0; pt.unfertCd = 0; });
          toast('💕 Đã xóa sạch hồi chiêu phối giống & đẻ trứng toàn bộ đàn thú!', 'good');
        };
      } else {
        body.querySelector('#gm-campmax').onclick = () => {
          state.campLevels = { tent: 10, forge: 10, workbench: 10, incubator: 10, vault: 10, bio_hatchery: 10, cryo_depot: 10, mecha_foundry: 10, beacon_tower: 10 };
          toast('🏰 Đã nâng Max Lv.10 toàn bộ 9 công trình Doanh Trại!', 'good'); saveGame(true);
        };
        body.querySelector('#gm-daynight').onclick = () => {
          state.isNight = !state.isNight;
          state.dayCycleSec = state.isNight ? 370 : 60;
          toast(state.isNight ? '🌙 Đã chuyển Ban Đêm!' : '☀ Đã chuyển Ban Ngày!', 'info');
          openModal('admin');
        };
        body.querySelector('#gm-weather').onchange = e => { state.weather = e.target.value; toast(`Thời tiết: ${state.weather}`, 'info'); };
        body.querySelector('#gm-dive-tp').onclick = () => { closeModal(); enterZone('deep_ocean', 2500, 2500, { isTeleport: true }); setTimeout(() => { state.diving = true; updateHUD(); }, 260); };
        body.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { closeModal(); enterZone(b.dataset.tp, undefined, undefined, { isTeleport: true }); });
      }
    }
    } finally {
      if (body && ov && !ov.classList.contains('hidden')) {
        if (!isSameModal) {
          body.scrollTop = 0;
          body.scrollLeft = 0;
        } else {
          const applyModalScrollRestore = () => {
            if (currentModal !== type || ov.classList.contains('hidden')) return;
            body.scrollTop = prevBodyScroll;
            body.scrollLeft = prevBodyScrollLeft;
            Object.keys(prevIdScrolls).forEach(id => {
              const targetEl = document.getElementById(id);
              if (targetEl && body.contains(targetEl)) {
                targetEl.scrollTop = prevIdScrolls[id].top;
                targetEl.scrollLeft = prevIdScrolls[id].left;
              }
            });
            if (prevChildScrolls.length && typeof body.querySelectorAll === 'function') {
              let ci = 0;
              body.querySelectorAll('*').forEach(el => {
                if (el.id && prevIdScrolls[el.id]) return;
                if (ci >= prevChildScrolls.length) return;
                if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) {
                  el.scrollTop = prevChildScrolls[ci].top;
                  el.scrollLeft = prevChildScrolls[ci].left;
                  ci++;
                }
              });
            }
          };
          applyModalScrollRestore();
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(applyModalScrollRestore);
        }
      }
    }
  }

  function deployFieldItem(type) {
    const def = (window.KNG.FIELD_DEPLOYABLES || []).find(x => x.id === type);
    if (!def) return;
    const costStr = Object.entries(def.cost).map(([k, v]) => `${v} ${(window.KNG.ITEMS[k]||{}).name||k}`).join(', ');
    if (!Object.entries(def.cost).every(([k, v]) => (state.inv[k] || 0) >= v)) {
      toast(`Cần ${costStr} để đặt ${def.name}!`, 'bad'); return;
    }
    Object.entries(def.cost).forEach(([k, v]) => { state.inv[k] -= v; });
    const px = state.player.x + Math.cos(state.player.aimAngle) * 58;
    const py = state.player.y + Math.sin(state.player.aimAngle) * 58;
    if (!state.builds[state.zoneId]) state.builds[state.zoneId] = [];
    const entry = { type: def.id, x: Math.round(px), y: Math.round(py) };
    if (def.id === 'field_chest') entry.inv = {};
    if (def.id === 'standing_torch') entry.lit = true;
    state.builds[state.zoneId].push(entry);
    if (def.id === 'field_bed') {
      state.bedSpawn = { zoneId: state.zoneId, x: entry.x, y: entry.y };
      toast('🛏️ Đã đặt Giường Dã Chiến & lưu làm điểm hồi sinh!', 'good');
    } else {
      toast(`✅ Đã đặt ${def.icon} ${def.name}!`, 'good');
    }
    saveGame(true);
  }
  window.KNG.deployFieldItem = deployFieldItem;

  function bindInputs() {
    window.addEventListener('resize', resize);
    let eHoldTimer = null, eHoldFired = false, ePressActive = false;
    let qTouchActive = false, qOriginX = 0, qOriginY = 0, eTouchActive = false;
    const beginInteractPress = () => {
      if (ePressActive || currentModal) return;
      ePressActive = true; eHoldFired = false;
      const petTarget = (state.mounted && state.activePet) ? state.activePet : getNearActivePet();
      if (petTarget) {
        eHoldTimer = setTimeout(() => {
          eHoldFired = true;
          openRadialWheel(petTarget);
        }, 300);
      }
    };
    const endInteractPress = () => {
      if (!ePressActive) return;
      ePressActive = false;
      if (eHoldTimer) { clearTimeout(eHoldTimer); eHoldTimer = null; }
      if (eHoldFired) return;
      closeRadialWheel();
      if (state.mounted && state.activePet) {
        const pNow = state.player;
        const mtNow = state.activePet;
        const nearBoss = (state.entities || []).some(e => e && !e.dead && e.isBoss && Math.hypot((e.x || 0) - pNow.x, (e.y || 0) - pNow.y) <= 750);
        const pDmgTs = Number(pNow.lastDamagedAt) || -99;
        const mDmgTs = Number(mtNow.lastDamagedAt) || -99;
        const recentHurt = (pDmgTs > 0 && (state.time - pDmgTs) >= 0 && (state.time - pDmgTs) <= 4.0)
          || (mDmgTs > 0 && (state.time - mDmgTs) >= 0 && (state.time - mDmgTs) <= 4.0);
        if (state.flying || nearBoss || recentHurt) {
          const nowMs = performance.now();
          if (!state._dismountConfirmUntil || nowMs > state._dismountConfirmUntil) {
            state._dismountConfirmUntil = nowMs + 1500;
            toast('🐎 Chạm Xuống lần nữa để xuống thú!', 'info');
            return;
          }
          state._dismountConfirmUntil = 0;
        }
        toggleMount();
      } else interactE();
    };

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (listeningBindKey) {
        e.preventDefault();
        if (e.code !== 'Escape') { customKeybinds[listeningBindKey] = e.code; saveKeybinds(); }
        listeningBindKey = null;
        if (currentModal === 'settings') openModal('settings');
        return;
      }
      keys[e.code] = true;
      if (!currentModal && /^Digit[0-9]$/.test(e.code) && hotbarCtrl) {
        const d = Number(e.code.slice(5));
        const idx = d === 0 ? 9 : d - 1;
        hotbarCtrl.selectSlot(idx);
        return;
      }
      if (e.code === getBind('skillQ')) { if (!e.repeat) startQAim(); }
      else if (e.code === getBind('dash')) { e.preventDefault(); performDash(); }
      else if (e.code === getBind('interact')) {
        if (!e.repeat) beginInteractPress();
      }
      else if (e.code === getBind('sit')) { state.sitting = !state.sitting; toast(state.sitting ? '🧘 Đang ngồi nghỉ (x2 hồi STA, giảm 50% bị phát hiện)!' : 'Đã đứng dậy.', 'info'); updateHUD(); }
      else if (e.code === getBind('mountSkill')) {
        if (state.mounted && state.activePet) {
          if (e.shiftKey) triggerMountBioSkill(state.player.aimAngle);
          else triggerMountSpecial(state.player.aimAngle);
        } else if (weaponCtrl && getWeapon().mode !== 'melee') {
          triggerManualReload();
        } else toggleMount();
      }
      else if (e.code === getBind('fly')) {
        if (currentModal === 'pet_detail') closeModal();
        else if (e.shiftKey || (state.mounted && state.activePet && state.activePet.habitat === 'air' && !currentModal && state.flying)) toggleFly();
        else if (state.mounted && state.activePet && !currentModal) openModal('pet_detail', state.activePet);
        else toggleFly();
      }
      else if (e.code === 'KeyO' && currentModal && arkSelectedItem) {
        const dropInv = arkSelectedSrc === 'player' ? state.inv : (currentModal === 'vault' ? state.vaultStorage : null);
        if (dropInv) { dropItemToGround(dropInv, arkSelectedItem, 1); openModal(currentModal); }
      }
      else if (e.code === getBind('grab')) toggleGrab();
      else if (e.code === getBind('ammo')) cycleAmmoMode();
      else if (e.code === getBind('spyglass')) useSpyglass();
      else if (e.code === 'KeyV') {
        if (e.repeat) return;
        if (isWhistleRadialOpen()) { closeWhistleRadial(); return; }
        _wrKeyHeldOpen = false;
        if (_wrKeyHoldTimer) clearTimeout(_wrKeyHoldTimer);
        _wrKeyHoldTimer = setTimeout(() => {
          _wrKeyHoldTimer = null;
          _wrKeyHeldOpen = true;
          openWhistleRadial('hold');
        }, 180);
      }
      else if (e.code === 'Period') startWhistleAim('attack');
      else if (e.code === 'Comma') startWhistleAim('rally');
      else if (e.code === 'KeyH') openModal('guide');
      else if (e.code === 'KeyY') { if (e.shiftKey) fireGroupWhistle('follow'); else useGrapplingHook(); }
      else if (e.code === 'KeyX') useSmokeBomb();
      else if (e.code === 'KeyU') { if (e.shiftKey) fireGroupWhistle('stop'); else { state.autoHunt = !state.autoHunt; updateHUD(); } }
      else if (e.code === 'Tab') { e.preventDefault(); if (currentModal === 'pet_detail' && lastPetDetailRef) { petCenterTab = petCenterTab === 'pet' ? 'player' : 'pet'; openModal('pet_detail', lastPetDetailRef); } else if (state.spyglass && state.spyglass.active) cycleSpyglassTarget(); else switchWeapon(); }
      else if (e.code === getBind('dive')) {
        const z = window.KNG.ZONES[state.zoneId];
        if (state.diving || canDiveAt(z, state.player.x, state.player.y)) toggleDive();
        else openModal('stats');
      }
      else if (e.code === getBind('tech')) { if (e.shiftKey) fireGroupWhistle('attack'); else openModal('tech'); }
      else if (e.code === getBind('bag')) openModal('bag');
      else if (e.code === 'KeyK') openModal('craft');
      else if (e.code === getBind('map')) openModal('worldmap');
      else if (e.code === 'KeyP') openModal('pets');
      else if (e.code === 'KeyJ') openModal('quests');
      else if (e.code === getBind('tribe')) openModal('tribe');
      else if (e.code === 'F9') { e.preventDefault(); if (state.isAdmin) openModal('admin'); }
      else if (e.code === 'Escape') {
        const hadOpen = !!(currentModal || isWhistleRadialOpen() || state.whistleAim || state.qAiming || state.relocatingDummy);
        state.relocatingDummy = false; closeRadialWheel(); closeWhistleRadial(); cancelWhistleAim(); state.qAiming = null; closeModal();
        if (!hadOpen && manualPaused) toggleManualPause(false);
      }
    });
    window.addEventListener('keyup', e => {
      keys[e.code] = false;
      if (e.code === getBind('skillQ')) finishQAim();
      else if (e.code === getBind('interact')) endInteractPress();
      else if (e.code === 'KeyV') {
        if (_wrKeyHoldTimer) {
          clearTimeout(_wrKeyHoldTimer);
          _wrKeyHoldTimer = null;
          if (!isWhistleRadialOpen()) openWhistleRadial('click');
        } else if (_wrKeyHeldOpen && isWhistleRadialOpen()) {
          _wrKeyHeldOpen = false;
          if (_wrActiveIdx >= 0) executeWhistleRadialSlice(_wrActiveIdx);
          else closeWhistleRadial();
        }
      }
    });

    canvas.addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      const wx = e.clientX - r.left - viewW / 2 + state.camX, wy = e.clientY - r.top - viewH / 2 + state.camY;
      state.mouseWorld = { x: wx, y: wy };
      if (state.qAiming && state.qAiming.active) {
        updateQAimWorld(wx, wy);
      } else {
        state.player.aimAngle = Math.atan2(wy - state.player.y, wx - state.player.x);
        state.player.faceX = wx >= state.player.x ? 1 : -1;
      }
    });
    canvas.addEventListener('mousedown', e => {
      if (currentModal || e.target !== canvas || isWhistleRadialOpen()) return;
      if (state.whistleAim) {
        e.preventDefault(); e.stopPropagation();
        state._suppressAttackUntil = performance.now() + 280;
        const wp = screenToWorld(e.clientX, e.clientY);
        if (wp) executeWhistleAim(wp.x, wp.y);
        return;
      }
      if (state.relocatingDummy && state.zoneId === 'camp') {
        const r = canvas.getBoundingClientRect();
        const z = state.camZoom || 1.0;
        const wx = (e.clientX - r.left - viewW / 2) / z + state.camX;
        const wy = (e.clientY - r.top - viewH / 2) / z + state.camY;
        const dum = (state.entities || []).find(x => x.isDummy);
        const zone = window.KNG.ZONES.camp;
        const nx = Math.max(80, Math.min((zone ? zone.width : 2800) - 80, Math.round(wx)));
        const ny = Math.max(80, Math.min((zone ? zone.height : 1800) - 80, Math.round(wy)));
        state.dummyPos = { x: nx, y: ny };
        if (dum) { dum.x = nx; dum.y = ny; }
        state.relocatingDummy = false;
        saveGame(true);
        toast(`📍 Đã đặt Bù Nhìn tại (${nx}, ${ny})!`, 'good');
        return;
      }
      if (state.spyglass && state.spyglass.active) {
        const r = canvas.getBoundingClientRect();
        const z = state.camZoom || 1.0;
        const wx = (e.clientX - r.left - viewW / 2) / z + state.camX;
        const wy = (e.clientY - r.top - viewH / 2) / z + state.camY;
        selectSpyglassAtWorld(wx, wy);
        return;
      }
      if (state.petWheelTarget) { closeRadialWheel(); return; }
      if (state.qAiming && state.qAiming.active) return;
      if (e.button === 2 && state.mounted && state.activePet) {
        triggerMountSecondaryAttack(state.player.aimAngle);
        return;
      }
      startAttackInput();
    });
    // ===== TRUE MULTI-TOUCH ID TRACKING (independent touch.identifier per control!) =====
    const findTouch = (list, id) => {
      if (id === null || id === undefined || !list) return null;
      for (let i = 0; i < list.length; i++) { if (list[i].identifier === id) return list[i]; }
      return null;
    };
    const bindTapBtn = (el, fn) => {
      if (!el) return;
      el.addEventListener('touchstart', e => {
        e.preventDefault(); e.stopPropagation();
        el._lastTap = performance.now();
        fn(e);
      }, { passive: false });
      el.addEventListener('click', e => {
        if (el._lastTap && performance.now() - el._lastTap < 420) return;
        fn(e);
      });
    };

    let joyTouchId = null, atkTouchId = null, sprintTouchId = null, qTouchId = null, msTouchId = null, eTouchId = null;

    canvas.addEventListener('touchstart', e => {
      if (currentModal || e.target !== canvas || isWhistleRadialOpen()) return;
      const t0 = e.changedTouches && e.changedTouches[0];
      if (!t0) return;
      // Strictly separate mobile HUD touch regions (left joystick & bottom-right action cluster)
      const inLeftJoy = t0.clientX < window.innerWidth * 0.42 && t0.clientY > window.innerHeight * 0.45;
      const inRightBtns = t0.clientX > window.innerWidth * 0.62 && t0.clientY > window.innerHeight * 0.45;
      if (inLeftJoy || inRightBtns) return;
      const r = canvas.getBoundingClientRect();
      const z = state.camZoom || 1.0;
      const wx = (t0.clientX - r.left - viewW / 2) / z + state.camX;
      const wy = (t0.clientY - r.top - viewH / 2) / z + state.camY;
      if (state.whistleAim) {
        e.stopPropagation();
        state._suppressAttackUntil = performance.now() + 280;
        const wp = screenToWorld(t0.clientX, t0.clientY);
        if (wp) executeWhistleAim(wp.x, wp.y);
        return;
      }
      if (state.relocatingDummy && state.zoneId === 'camp') {
        const dum = (state.entities || []).find(x => x.isDummy);
        const zone = window.KNG.ZONES.camp;
        const nx = Math.max(80, Math.min((zone ? zone.width : 2800) - 80, Math.round(wx)));
        const ny = Math.max(80, Math.min((zone ? zone.height : 1800) - 80, Math.round(wy)));
        state.dummyPos = { x: nx, y: ny };
        if (dum) { dum.x = nx; dum.y = ny; }
        state.relocatingDummy = false;
        saveGame(true);
        toast(`📍 Đã đặt Bù Nhìn tại (${nx}, ${ny})!`, 'good');
        return;
      }
      if (state.spyglass && state.spyglass.active) { selectSpyglassAtWorld(wx, wy); return; }
      // Smart Tap vs Long-Press on nearby tamed pets (<= 95px from player)
      if (!state.mounted) {
        const tappedPet = (state.pets || []).find(pt => {
          if (pt.zoneId !== state.zoneId) return false;
          const sp = window.KNG.CREATURE_MAP[pt.creatureId];
          const tr = (window.KNG.ModelEngine && window.KNG.ModelEngine.getTouchRadius) ? window.KNG.ModelEngine.getTouchRadius(pt, sp) : 32;
          return Math.hypot(pt.x - wx, pt.y - wy) <= tr && Math.hypot(pt.x - state.player.x, pt.y - state.player.y) <= 95;
        });
        if (tappedPet) {
          let holdFired = false;
          const lpId = t0.identifier, sx = t0.clientX, sy = t0.clientY;
          clearTimeout(petLongPressTimer);
          petLongPressTimer = setTimeout(() => {
            holdFired = true;
            openRadialWheel(tappedPet);
          }, 380);
          const cancelLp = (ev) => {
            const mt = findTouch(ev.changedTouches, lpId);
            if (mt && Math.hypot(mt.clientX - sx, mt.clientY - sy) > 12) {
              clearTimeout(petLongPressTimer); petLongPressTimer = null;
              canvas.removeEventListener('touchmove', cancelLp);
              canvas.removeEventListener('touchend', endLp);
              canvas.removeEventListener('touchcancel', endLp);
            }
          };
          const endLp = (ev) => {
            if (!findTouch(ev.changedTouches, lpId)) return;
            clearTimeout(petLongPressTimer); petLongPressTimer = null;
            canvas.removeEventListener('touchmove', cancelLp);
            canvas.removeEventListener('touchend', endLp);
            canvas.removeEventListener('touchcancel', endLp);
            if (!holdFired) {
              const tsp = window.KNG.CREATURE_MAP[tappedPet.creatureId];
              if (window.KNG.canSpeciesRide && window.KNG.canSpeciesRide(tsp, tappedPet) && tappedPet.saddle) {
                state.activePet = tappedPet; toggleMount();
              } else {
                openModal('pet_detail', tappedPet);
              }
            }
          };
          canvas.addEventListener('touchmove', cancelLp, { passive: true });
          canvas.addEventListener('touchend', endLp, { passive: true });
          canvas.addEventListener('touchcancel', endLp, { passive: true });
          return;
        }
      }
      if (tapAim) return;
      if (touchNav) touchNav.startTouch(t0.identifier, wx, wy);
    }, { passive: true });
    if (tapAim) {
      tapAim.bindCanvas(
        canvas,
        screenToWorld,
        () => running && !currentModal && !state.whistleAim && !isWhistleRadialOpen() && performance.now() >= (state._suppressAttackUntil || 0) && !(state.spyglass && state.spyglass.active),
        (wx, wy) => {
          const dx = wx - state.player.x, dy = wy - state.player.y;
          if (dx * dx + dy * dy > 4) {
            state.player.aimAngle = Math.atan2(dy, dx);
            state.player.faceX = dx >= 0 ? 1 : -1;
            state.player.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up');
          }
        },
        () => {
          if (state.ghostPlaceId) {
            const gid = state.ghostPlaceId; state.ghostPlaceId = null;
            deployFieldItem(gid);
          } else if (state.equippedSnare && !state.mounted) {
            releaseSnareThrow(true);
          } else {
            performAttack();
          }
        }
      );
    }
    canvas.addEventListener('touchmove', e => {
      if (!touchNav || !touchNav.holding || currentModal) return;
      const t = findTouch(e.changedTouches, touchNav.touchId);
      if (!t) return;
      const r = canvas.getBoundingClientRect();
      const z = state.camZoom || 1.0;
      const wx = (t.clientX - r.left - viewW / 2) / z + state.camX;
      const wy = (t.clientY - r.top - viewH / 2) / z + state.camY;
      touchNav.moveTouch(t.identifier, wx, wy);
    }, { passive: true });
    const endCanvasNav = (e) => {
      if (!touchNav) return;
      for (let i = 0; i < (e.changedTouches || []).length; i++) {
        touchNav.endTouch(e.changedTouches[i].identifier);
      }
    };
    canvas.addEventListener('touchend', endCanvasNav, { passive: true });
    canvas.addEventListener('touchcancel', endCanvasNav, { passive: true });
    window.addEventListener('mouseup', () => {
      endAttackInput(false);
      if (state.qAiming && state.qAiming.active && !qTouchActive) finishQAim();
      if (ePressActive && !eTouchActive) endInteractPress();
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    document.querySelectorAll('[data-modal]').forEach(btn => bindTapBtn(btn, () => { closeRadialWheel(); openModal(btn.dataset.modal); }));
    bindTapBtn(document.getElementById('btn-open-hero'), () => openModal('stats'));
    bindTapBtn(document.getElementById('btn-gm-hud'), () => { if (state.isAdmin) openModal('admin'); });
    bindTapBtn(document.getElementById('btn-pause-single'), () => toggleManualPause());
    bindTapBtn(document.getElementById('btn-resume-single'), () => toggleManualPause(false));
    const whBtn = document.getElementById('btn-whistle-mini');
    const wrOverlay = document.getElementById('whistle-radial-overlay');
    const findWrTouch = (touchList) => {
      if (!touchList || _wrTouchId === null) return null;
      for (let i = 0; i < touchList.length; i++) {
        if (touchList[i].identifier === _wrTouchId) return touchList[i];
      }
      return null;
    };
    if (whBtn) {
      let whDownAt = 0;
      whBtn.addEventListener('pointerdown', (e) => {
        if (_wrPointerId !== null && e.pointerId !== _wrPointerId) return;
        e.preventDefault(); e.stopPropagation();
        whDownAt = performance.now();
        _wrPointerId = e.pointerId;
        if (_wrHoldTimer) clearTimeout(_wrHoldTimer);
        _wrHoldTimer = setTimeout(() => {
          _wrHoldTimer = null;
          openWhistleRadial('hold');
        }, 180);
      });
      whBtn.addEventListener('touchstart', (e) => {
        if (_wrTouchId === null && e.changedTouches && e.changedTouches[0]) {
          _wrTouchId = e.changedTouches[0].identifier;
        }
      }, { passive: true });
      const onWhMove = (e) => {
        if (!isWhistleRadialOpen() || _wrPointerId === null || e.pointerId !== _wrPointerId) return;
        e.preventDefault();
        setWhistleRadialHighlight(pickWhistleRadialSliceAt(e.clientX, e.clientY));
      };
      const onWhUp = (e) => {
        if (_wrPointerId === null || e.pointerId !== _wrPointerId) return;
        const heldMs = performance.now() - whDownAt;
        if (_wrHoldTimer) {
          clearTimeout(_wrHoldTimer); _wrHoldTimer = null;
          if (heldMs < 180) {
            if (isWhistleRadialOpen()) closeWhistleRadial();
            else openWhistleRadial('click');
          }
          _wrPointerId = null;
          _wrTouchId = null;
          return;
        }
        if (isWhistleRadialOpen() && _wrMode === 'hold') {
          const pick = pickWhistleRadialSliceAt(e.clientX, e.clientY);
          if (pick >= 0) executeWhistleRadialSlice(pick);
          else closeWhistleRadial();
        }
        _wrPointerId = null;
        _wrTouchId = null;
      };
      const onWhCancel = (e) => {
        if (_wrPointerId !== null && e && e.pointerId !== undefined && e.pointerId !== _wrPointerId) return;
        if (_wrHoldTimer) { clearTimeout(_wrHoldTimer); _wrHoldTimer = null; }
        _wrPointerId = null;
        _wrTouchId = null;
      };
      window.addEventListener('pointermove', onWhMove, { passive: false });
      window.addEventListener('pointerup', onWhUp);
      window.addEventListener('pointercancel', onWhCancel);
    }
    if (wrOverlay) {
      const stopWr = (e) => { e.preventDefault(); e.stopPropagation(); };
      wrOverlay.addEventListener('pointermove', (e) => {
        if (!isWhistleRadialOpen()) return;
        if (_wrPointerId !== null && e.pointerId !== _wrPointerId) return;
        stopWr(e);
        setWhistleRadialHighlight(pickWhistleRadialSliceAt(e.clientX, e.clientY));
      });
      wrOverlay.addEventListener('pointerdown', (e) => {
        if (!isWhistleRadialOpen()) return;
        if (_wrPointerId !== null && e.pointerId !== _wrPointerId) return;
        _wrPointerId = e.pointerId;
        stopWr(e);
        const pick = pickWhistleRadialSliceAt(e.clientX, e.clientY);
        setWhistleRadialHighlight(pick);
      });
      wrOverlay.addEventListener('pointerup', (e) => {
        if (!isWhistleRadialOpen()) return;
        if (_wrPointerId !== null && e.pointerId !== _wrPointerId) return;
        stopWr(e);
        const pick = pickWhistleRadialSliceAt(e.clientX, e.clientY);
        _wrPointerId = null;
        _wrTouchId = null;
        if (pick >= 0) executeWhistleRadialSlice(pick);
        else closeWhistleRadial();
      });
      wrOverlay.addEventListener('pointercancel', (e) => {
        if (_wrPointerId !== null && e.pointerId !== _wrPointerId) return;
        _wrPointerId = null;
        _wrTouchId = null;
      });
      wrOverlay.addEventListener('touchstart', (e) => {
        if (!isWhistleRadialOpen()) return;
        if (_wrTouchId === null && e.changedTouches && e.changedTouches[0]) {
          _wrTouchId = e.changedTouches[0].identifier;
        }
        stopWr(e);
      }, { passive: false });
      wrOverlay.addEventListener('touchmove', (e) => {
        if (!isWhistleRadialOpen()) return;
        const t = findWrTouch(e.touches);
        if (!t) return;
        stopWr(e);
        setWhistleRadialHighlight(pickWhistleRadialSliceAt(t.clientX, t.clientY));
      }, { passive: false });
      wrOverlay.addEventListener('touchend', (e) => {
        if (!isWhistleRadialOpen()) return;
        const t = findWrTouch(e.changedTouches);
        if (!t) return;
        stopWr(e);
        const pick = pickWhistleRadialSliceAt(t.clientX, t.clientY);
        _wrTouchId = null;
        _wrPointerId = null;
        if (pick >= 0) executeWhistleRadialSlice(pick);
        else closeWhistleRadial();
      }, { passive: false });
      wrOverlay.addEventListener('touchcancel', (e) => {
        if (_wrTouchId === null) return;
        const t = findWrTouch(e.changedTouches);
        if (!t) return;
        _wrTouchId = null;
        _wrPointerId = null;
      }, { passive: true });
    }
    document.querySelectorAll('#quick-whistle-bar [data-qw]').forEach(btn => {
      bindTapBtn(btn, () => {
        const act = btn.dataset.qw;
        const qb = document.getElementById('quick-whistle-bar');
        if (act === 'follow') {
          window.KNG.Taming.whistleFollowAll(state.pets, state.zoneId, state.player.x, state.player.y);
          toast('📣 Cả đàn: Đi Theo!', 'good');
        } else if (act === 'attack') {
          let tgt = (state.lastHitEntity && !state.lastHitEntity.dead && !state.lastHitEntity.sleeping && !state.lastHitEntity.hackable) ? state.lastHitEntity : null;
          if (!tgt) {
            let bestBoss = null, bestBossD = 950;
            let bestNear = null, bestNearD = 520;
            (state.entities || []).forEach(e => {
              if (!e || e.dead || e.sleeping || e.hackable) return;
              const d = Math.hypot((e.x || 0) - state.player.x, (e.y || 0) - state.player.y);
              if (e.isBoss && d <= 950 && d < bestBossD) { bestBossD = d; bestBoss = e; }
              else if (!e.isBoss && d <= 520 && d < bestNearD) { bestNearD = d; bestNear = e; }
            });
            tgt = bestBoss || bestNear;
          }
          if (tgt) {
            window.KNG.Taming.whistleAttackTarget(state.pets, state.zoneId, state.player.x, state.player.y, tgt);
            toast(`📣 Cả đàn tấn công ${tgt.name}!`, 'good');
          } else toast('Chưa có mục tiêu ở gần để ra lệnh!', 'info');
        } else if (act === 'stay') {
          window.KNG.Taming.setFlockBehavior(state.pets.filter(pt => pt.zoneId === state.zoneId), { moveMode: 'stay' }, state.player.x, state.player.y);
          toast('📣 Cả đàn: Đứng Yên!', 'info');
        } else if (act === 'passive') {
          window.KNG.Taming.whistleStopPassive(state.pets, state.zoneId, state.player.x, state.player.y);
          toast('📣 Cả đàn: Thụ Động!', 'info');
        } else if (act === 'more') {
          if (qb) qb.classList.add('hidden');
          openModal('whistle');
          return;
        }
        if (qb) qb.classList.add('hidden');
        saveGame(true);
      });
    });
    bindTapBtn(document.getElementById('btn-cancel-whistle-aim'), cancelWhistleAim);
    const evBannerEl = document.getElementById('hud-event-banner');
    if (evBannerEl) {
      evBannerEl.style.cursor = 'pointer';
      evBannerEl.style.pointerEvents = 'auto';
      evBannerEl.title = 'Chạm để xem Sự Kiện Thế Giới';
      evBannerEl.addEventListener('click', () => {
        if (state.worldEvent && state.worldEvent.type === 'merchant_fair') openModal('shop');
        else openModal('worldmap');
      });
    }
    if (miniCanvas) {
      miniCanvas.addEventListener('click', (ev) => {
        if (state.whistleAim && state.whistleAim.mode === 'rally') {
          const zone = window.KNG.ZONES[state.zoneId]; if (!zone) return;
          const r = miniCanvas.getBoundingClientRect();
          const wx = ((ev.clientX - r.left) / Math.max(1, r.width)) * zone.width;
          const wy = ((ev.clientY - r.top) / Math.max(1, r.height)) * zone.height;
          executeWhistleAim(wx, wy);
          return;
        }
        openModal('worldmap');
      });
    }
    window.KNG._durabilityHooks = {
      toast, recalcStats, saveGame, updateHUD, openModal,
      getCurrentModal: () => currentModal
    };
    if (hotbarCtrl) {
      hotbarCtrl.init({
        onSlotClick: (idx, resolved) => {
          const bagOpenNow = currentModal === 'bag' || currentModal === 'craft' || currentModal === 'vault' || currentModal === 'campfire' || currentModal === 'pet_detail';
          if (bagOpenNow && arkSelectedToken) {
            assignTokenToHotbar(arkSelectedToken, idx);
            arkSelectedToken = null;
            return;
          }
          if (bagOpenNow) return;
          hotbarCtrl.selectSlot(idx, resolved);
        },
        onSlotActivate: (idx, sl) => {
          if (!sl) return;
          if (sl.kind === 'weapon') {
            clearEquippedSnare();
            if (!state.ownedWeapons.includes(sl.id)) { state.hotbar[idx] = null; updateHUD(); return; }
            const dV = window.KNG.ArkDurabilityV226;
            const wBroken = dV && dV.isBroken('weapon', sl.id, state);
            if (state.player.weaponId === sl.id) {
              if (wBroken && dV.isStoneEra('weapon', sl.id) && dV.canAffordRepair('weapon', sl.id, state, 'hotbar')) {
                dV.repairItem('weapon', sl.id, state, { context: 'hotbar', toast, recalcStats, saveGame, updateHUD });
                return;
              }
              state.player.weaponId = 'fists';
              hotbarCtrl.showItemToast('✊ Đã cất: Tay Không');
            } else {
              state.player.weaponId = sl.id;
              state.ghostPlaceId = null;
              if (wBroken && dV.isStoneEra('weapon', sl.id) && dV.canAffordRepair('weapon', sl.id, state, 'hotbar')) {
                hotbarCtrl.showItemToast(`🔧 ${sl.name} đã hỏng — chạm lại để sửa nhanh!`);
              } else if (wBroken) {
                hotbarCtrl.showItemToast(`🔧 ${sl.name} đã hỏng!`);
              } else {
                hotbarCtrl.showItemToast(`${sl.icon || '⚔'} ${sl.name}`);
              }
            }
            updateHUD();
          } else if (sl.kind === 'place') {
            clearEquippedSnare();
            if (state.ghostPlaceId === sl.id) {
              state.ghostPlaceId = null;
              deployFieldItem(sl.id);
            } else {
              state.ghostPlaceId = sl.id;
              hotbarCtrl.showItemToast(`${sl.icon || '🔥'} ${sl.name} (chạm lại để đặt)`);
            }
            updateHUD();
          } else if (sl.kind === 'armor') {
            equipArmorToSlot(sl.id);
            hotbarCtrl.showItemToast(`🛡️ Mặc ${sl.name}`);
          } else if (sl.kind === 'item') {
            const used = useConsumableById(sl.id);
            if (!used) hotbarCtrl.showItemToast(`${sl.icon || '📦'} ${sl.name}`);
            if ((state.inv[sl.id] || 0) <= 0) state.hotbar[idx] = null;
            saveGame(true); updateHUD();
          }
        },
        onDropAssign: (idx, payload) => {
          const tok = payload.token || (payload.id ? 'i:' + payload.id : null);
          if (tok) assignTokenToHotbar(tok, idx);
        },
        onSwapSlots: (fromIdx, toIdx) => {
          if (fromIdx === toIdx || !Array.isArray(state.hotbar)) return;
          const tmp = state.hotbar[fromIdx];
          state.hotbar[fromIdx] = state.hotbar[toIdx];
          state.hotbar[toIdx] = tmp;
          saveGame(true); updateHUD();
        },
        onClearSlot: (idx) => {
          if (!Array.isArray(state.hotbar) || !state.hotbar[idx]) return;
          state.hotbar[idx] = null;
          saveGame(true); updateHUD();
          hotbarCtrl.showItemToast(`Đã tháo ô ${idx === 9 ? 0 : idx + 1}`);
        },
        onToggleBag: () => {
          if (currentModal === 'bag' || currentModal === 'craft' || currentModal === 'vault' || currentModal === 'campfire' || currentModal === 'pet_detail') closeModal();
          else openModal('bag');
        }
      });
    }
    document.getElementById('modal-close').onclick = closeModal;

    // MOBA Skill Cancel Zone helper
    const cancelEl = document.getElementById('skill-cancel-zone');
    const isInCancelZone = (cx, cy) => {
      if (!cancelEl || cancelEl.classList.contains('hidden')) return false;
      const r = cancelEl.getBoundingClientRect();
      return cx >= r.left - 14 && cx <= r.right + 14 && cy >= r.top - 14 && cy <= r.bottom + 14;
    };
    const setCancelUI = (show, over) => {
      if (!cancelEl) return;
      cancelEl.classList.toggle('hidden', !show);
      cancelEl.classList.toggle('active', !!(show && over));
    };

    // Twin-Stick 360° Attack Button (Tap = Auto-Aim, Hold & Drag >12px = 360° Twin-Stick Aim!)
    const atkBtn = document.getElementById('btn-attack');
    let atkOriginX = 0, atkOriginY = 0, atkDragged = false;
    atkBtn.addEventListener('mousedown', () => { startAttackInput(); });
    atkBtn.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      const t = e.changedTouches[0];
      if (!t || atkTouchId !== null) return;
      atkTouchId = t.identifier;
      const br = atkBtn.getBoundingClientRect();
      atkOriginX = br.left + br.width / 2; atkOriginY = br.top + br.height / 2;
      atkDragged = false;
      if (!(state.equippedSnare && !state.mounted)) {
        // Auto-aim to nearest alive enemy within 260px on quick tap
        let nearE = null, nearD = 260;
        (state.entities || []).forEach(en => {
          if (en.dead || en.sleeping || en.hackable) return;
          const d = Math.hypot(en.x - state.player.x, en.y - state.player.y);
          if (d < nearD) { nearD = d; nearE = en; }
        });
        if (nearE) { state.player.aimAngle = Math.atan2(nearE.y - state.player.y, nearE.x - state.player.x); state.player.faceX = nearE.x >= state.player.x ? 1 : -1; }
      }
      state.attackAim = { active: true, dragged: false, angle: state.player.aimAngle || 0 };
      startAttackInput();
      if (state.equippedSnare && !state.mounted) setCancelUI(true, false);
    }, { passive: false });

    // Mobile & PC Hold-Q MOBA Skill Targeting Button (independent touch ID + Cancel Zone)
    const qBtn = document.getElementById('btn-skill-q');
    qBtn.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); startQAim(); });
    qBtn.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      if (state.mounted && state.activePet) {
        triggerMountSecondaryAttack(state.player && state.player.aimAngle);
        return;
      }
      const t0 = e.changedTouches[0];
      if (!t0 || qTouchId !== null) return;
      qTouchId = t0.identifier; qTouchActive = true;
      const br = qBtn.getBoundingClientRect();
      qOriginX = br.left + br.width / 2; qOriginY = br.top + br.height / 2;
      startQAim(); setCancelUI(true, false);
      if (state.qAiming) {
        const dx = t0.clientX - qOriginX, dy = t0.clientY - qOriginY;
        if (Math.hypot(dx, dy) > 8) updateQAimWorld(state.player.x + dx * 4.2, state.player.y + dy * 4.2);
      }
    }, { passive: false });

    // Dash / Hold-to-Sit button (tap = Dash, hold 0.3s = toggle Crouch/Sit, isolated touch.identifier)
    const dashBtn = document.getElementById('btn-dash');
    if (dashBtn) {
      let dashHoldTimer = null, dashHoldFired = false, dashTouchId = null;
      const startDashPress = () => {
        dashHoldFired = false;
        if (dashHoldTimer) clearTimeout(dashHoldTimer);
        dashHoldTimer = setTimeout(() => {
          dashHoldFired = true;
          state.sitting = !state.sitting;
          toast(state.sitting ? '🧘 Đang ngồi lén lút (x2 hồi STA)!' : 'Đã đứng dậy.', 'info');
          updateHUD();
        }, 300);
      };
      const endDashPress = () => {
        if (dashHoldTimer) { clearTimeout(dashHoldTimer); dashHoldTimer = null; }
        if (!dashHoldFired) performDash();
        dashHoldFired = false;
      };
      dashBtn.addEventListener('touchstart', e => {
        e.preventDefault(); e.stopPropagation();
        const t0 = e.changedTouches[0];
        if (!t0 || dashTouchId !== null) return;
        dashTouchId = t0.identifier; dashBtn._t = true;
        startDashPress();
      }, { passive: false });
      dashBtn.addEventListener('touchend', e => {
        if (!findTouch(e.changedTouches, dashTouchId)) return;
        e.preventDefault(); e.stopPropagation();
        dashTouchId = null;
        endDashPress();
      });
      dashBtn.addEventListener('touchcancel', e => {
        if (!findTouch(e.changedTouches, dashTouchId)) return;
        dashTouchId = null;
        if (dashHoldTimer) { clearTimeout(dashHoldTimer); dashHoldTimer = null; }
        dashHoldFired = false;
      });
      dashBtn.addEventListener('mousedown', e => { if (dashBtn._t) return; e.preventDefault(); startDashPress(); });
      dashBtn.addEventListener('mouseup', () => { if (dashBtn._t) { dashBtn._t = false; return; } endDashPress(); });
    }

    // Mobile & PC Mount Special Skill Button (Quick Tap OR Hold-Drag 360° Aim with independent touch ID!)
    const msBtn = document.getElementById('btn-mount-skill');
    let msOriginX = 0, msOriginY = 0, msTouch = false;
    const startMs = () => {
      if (!state.mounted || !state.activePet) return;
      const msp = window.KNG.CREATURE_MAP[state.activePet.creatureId];
      const sk = window.KNG.getCreatureSpecial && window.KNG.getCreatureSpecial(msp, state.activePet.element);
      if (!sk) { performMountRoar(); return; }
      const br = msBtn.getBoundingClientRect();
      msOriginX = br.left + br.width / 2; msOriginY = br.top + br.height / 2;
      state.mountSkillAim = { active: true, angle: state.player.aimAngle || 0, range: sk.range || 280, color: sk.color || '#2ae8ff', startAt: performance.now(), dragged: false };
    };
    const moveMs = (cx, cy) => {
      if (!state.mountSkillAim || !state.mountSkillAim.active) return;
      const dx = cx - msOriginX, dy = cy - msOriginY;
      if (Math.hypot(dx, dy) > 10) { state.mountSkillAim.dragged = true; state.mountSkillAim.angle = Math.atan2(dy, dx); }
    };
    const endMs = () => {
      if (!state.mountSkillAim || !state.mountSkillAim.active) return;
      const msa = state.mountSkillAim; state.mountSkillAim = null;
      triggerMountSpecial(msa.dragged ? msa.angle : undefined);
    };
    if (msBtn) {
      msBtn.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); msTouch = false; startMs(); });
      window.addEventListener('mousemove', e => { if (state.mountSkillAim && state.mountSkillAim.active && !msTouch) moveMs(e.clientX, e.clientY); });
      window.addEventListener('mouseup', () => { if (state.mountSkillAim && state.mountSkillAim.active && !msTouch) endMs(); });
      msBtn.addEventListener('touchstart', e => {
        e.preventDefault(); e.stopPropagation();
        const t0 = e.changedTouches[0];
        if (!t0 || msTouchId !== null) return;
        msTouchId = t0.identifier; msTouch = true; startMs(); setCancelUI(true, false);
      }, { passive: false });
    }

    // Secondary signature bio-skill button (independent multi-touch tap)
    const msBtn2 = document.getElementById('btn-mount-skill-2');
    bindTapBtn(msBtn2, () => triggerMountBioSkill());
    bindTapBtn(document.getElementById('btn-mount-atk2'), () => triggerMountSecondaryAttack());
    bindTapBtn(document.getElementById('btn-mount-inv'), () => { if (state.mounted && state.activePet) openModal('pet_detail', state.activePet); });
    bindTapBtn(document.getElementById('btn-reload'), triggerManualReload);

    // Dual Tap/Hold Mobile Interact Button (E) — independent touch ID
    const eBtn = document.getElementById('btn-interact');
    eBtn.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); beginInteractPress(); });
    eBtn.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      const t0 = e.changedTouches[0];
      if (!t0 || eTouchId !== null) return;
      eTouchId = t0.identifier; eTouchActive = true; beginInteractPress();
    }, { passive: false });

    bindTapBtn(document.getElementById('btn-fly'), toggleFly);
    bindTapBtn(document.getElementById('btn-grab'), toggleGrab);
    bindTapBtn(document.getElementById('btn-dive'), toggleDive);
    bindTapBtn(document.getElementById('btn-roar'), performMountRoar);
    bindTapBtn(document.getElementById('btn-toggle-tracker'), () => {
      const b = document.getElementById('tracker-body'); b.classList.toggle('hidden');
      document.getElementById('tracker-arrow').textContent = b.classList.contains('hidden') ? '▸' : '▾';
    });
    bindTapBtn(document.getElementById('btn-toggle-chat'), () => document.getElementById('chat-panel').classList.toggle('collapsed'));
    const bAudioHud = document.getElementById('btn-audio-mute');
    if (bAudioHud) {
      if (window.KNG.Audio) bAudioHud.textContent = window.KNG.Audio.getPrefs().muted ? '🔇' : '🔊';
      bindTapBtn(bAudioHud, () => {
        if (!window.KNG.Audio) return;
        const m = window.KNG.Audio.toggleMute();
        bAudioHud.textContent = m ? '🔇' : '🔊';
        toast(m ? '🔇 Đã tắt âm thanh.' : '🔊 Đã bật âm thanh sinh thái!', 'info');
      });
    }
    document.querySelectorAll('[data-emote]').forEach(eb => bindTapBtn(eb, () => {
      const [icon, text] = eb.dataset.emote.split('|');
      state.player.emote = { icon, text, until: Date.now() + 3800 };
      if (window.KNG.MP && window.KNG.MP.sendEmote) window.KNG.MP.sendEmote(state.player.name, icon, text);
      if (window.KNG.Audio) window.KNG.Audio.play('emote');
      logChat(`${state.player.name}: ${icon} ${text}`, '');
    }));
    const sendChatMessage = () => {
      const inp = document.getElementById('chat-input');
      if (!inp) return;
      const txt = inp.value.trim(); if (!txt) return;
      const ch = (document.getElementById('chat-channel') || {}).value || 'world';
      const pre = ch === 'tribe' ? '[Bộ Lạc] ' : '';
      logChat(`${pre}${state.isGM ? '[GM] ' : ''}${state.player.name}: ${txt}`, ch === 'tribe' ? 'sys' : '');
      window.KNG.MP.sendChat(state.player.name, txt, ch, state.isGM, state.tribe ? state.tribe.id : null);
      inp.value = '';
    };
    const chatPanelEl = document.getElementById('chat-panel');
    const chatInputEl = document.getElementById('chat-input');
    if (chatPanelEl) {
      ['touchstart', 'mousedown', 'pointerdown'].forEach(evName => {
        chatPanelEl.addEventListener(evName, (ev) => { ev.stopPropagation(); }, { passive: true });
      });
    }
    if (chatInputEl) {
      ['touchstart', 'mousedown', 'pointerdown'].forEach(evName => {
        chatInputEl.addEventListener(evName, (ev) => { ev.stopPropagation(); }, { passive: true });
      });
      chatInputEl.addEventListener('keydown', (ev) => {
        ev.stopPropagation();
        if (ev.key === 'Enter') {
          ev.preventDefault();
          sendChatMessage();
        }
      });
    }
    bindTapBtn(document.getElementById('btn-chat-send'), sendChatMessage);

    // Joystick — tracks ONLY its own joyTouchId so right-hand fingers never steal or drop it!
    const jz = document.getElementById('joystick-zone'), knob = document.getElementById('joystick-knob');
    const jMove = (cx, cy) => {
      const r = jz.getBoundingClientRect(); let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy), max = 34; if (dist > max) { dx = dx / dist * max; dy = dy / dist * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`; joy.dx = dx / max; joy.dy = dy / max;
    };
    jz.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      joyTouchId = t.identifier; joy.active = true; jMove(t.clientX, t.clientY);
    }, { passive: false });

    // Unified window multi-touch move/end router keyed STRICTLY by touch.identifier
    window.addEventListener('touchmove', e => {
      const jt = findTouch(e.changedTouches, joyTouchId);
      if (jt) { e.preventDefault(); jMove(jt.clientX, jt.clientY); }
      const at = findTouch(e.changedTouches, atkTouchId);
      if (at) {
        e.preventDefault();
        if (state.snareCharging) setCancelUI(true, isInCancelZone(at.clientX, at.clientY));
        const dx = at.clientX - atkOriginX, dy = at.clientY - atkOriginY;
        if (Math.hypot(dx, dy) > 12) {
          atkDragged = true;
          const a = Math.atan2(dy, dx);
          state.player.aimAngle = a; state.player.faceX = Math.cos(a) >= 0 ? 1 : -1;
          state.player.dir = Math.abs(Math.cos(a)) >= Math.abs(Math.sin(a)) ? (Math.cos(a) >= 0 ? 'right' : 'left') : (Math.sin(a) >= 0 ? 'down' : 'up');
          state.attackAim = { active: true, dragged: true, angle: a };
        }
      }
      const qt = findTouch(e.changedTouches, qTouchId);
      if (qt && qTouchActive && state.qAiming) {
        e.preventDefault();
        setCancelUI(true, isInCancelZone(qt.clientX, qt.clientY));
        const dx = qt.clientX - qOriginX, dy = qt.clientY - qOriginY;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const ratio = Math.min(1, dist / 70), ang = Math.atan2(dy, dx);
          updateQAimWorld(state.player.x + Math.cos(ang) * ratio * 280, state.player.y + Math.sin(ang) * ratio * 280);
        }
      }
      const mst = findTouch(e.changedTouches, msTouchId);
      if (mst && msTouch) {
        e.preventDefault();
        setCancelUI(true, isInCancelZone(mst.clientX, mst.clientY));
        moveMs(mst.clientX, mst.clientY);
      }
    }, { passive: false });

    const onGlobalTouchEnd = e => {
      if (findTouch(e.changedTouches, joyTouchId)) {
        joyTouchId = null; joy.active = false; joy.dx = 0; joy.dy = 0; knob.style.transform = 'translate(0,0)';
      }
      const atEnd = findTouch(e.changedTouches, atkTouchId);
      if (atEnd) {
        const wasCharging = !!state.snareCharging;
        const cancelledSnare = wasCharging && isInCancelZone(atEnd.clientX, atEnd.clientY);
        atkTouchId = null; atkDragged = false; state.attackAim = null;
        if (wasCharging) setCancelUI(false, false);
        if (cancelledSnare) { endAttackInput(true); toast('✕ Đã hủy ném!', 'info'); }
        else endAttackInput(false);
      }
      if (findTouch(e.changedTouches, sprintTouchId)) { sprintTouchId = null; state.sprintHold = false; }
      const qtEnd = findTouch(e.changedTouches, qTouchId);
      if (qtEnd) {
        const cancelled = isInCancelZone(qtEnd.clientX, qtEnd.clientY);
        qTouchId = null; qTouchActive = false; setCancelUI(false, false);
        if (cancelled) { state.qAiming = null; toast('✕ Đã hủy tung chiêu!', 'info'); }
        else finishQAim();
      }
      const mstEnd = findTouch(e.changedTouches, msTouchId);
      if (mstEnd) {
        const cancelled = isInCancelZone(mstEnd.clientX, mstEnd.clientY);
        msTouchId = null; setCancelUI(false, false);
        if (cancelled) { state.mountSkillAim = null; toast('✕ Đã hủy chiêu thú!', 'info'); }
        else if (msTouch) endMs();
        msTouch = false;
      }
      if (findTouch(e.changedTouches, eTouchId)) { eTouchId = null; eTouchActive = false; endInteractPress(); }
    };
    window.addEventListener('touchend', onGlobalTouchEnd);
    window.addEventListener('touchcancel', e => {
      if (findTouch(e.changedTouches, joyTouchId)) { joyTouchId = null; joy.active = false; joy.dx = 0; joy.dy = 0; knob.style.transform = 'translate(0,0)'; }
      if (findTouch(e.changedTouches, atkTouchId)) { atkTouchId = null; atkDragged = false; state.attackAim = null; setCancelUI(false, false); endAttackInput(true); }
      if (findTouch(e.changedTouches, sprintTouchId)) { sprintTouchId = null; state.sprintHold = false; }
      if (findTouch(e.changedTouches, qTouchId)) { qTouchId = null; qTouchActive = false; state.qAiming = null; setCancelUI(false, false); }
      if (findTouch(e.changedTouches, msTouchId)) { msTouchId = null; state.mountSkillAim = null; msTouch = false; setCancelUI(false, false); }
      if (findTouch(e.changedTouches, eTouchId)) { eTouchId = null; eTouchActive = false; if (eHoldTimer) { clearTimeout(eHoldTimer); eHoldTimer = null; } ePressActive = false; }
    });
  }

  function startGame(openMulti, account) {
    if (gameStarted) return;
    gameStarted = true;
    _lastAvatarHeroId = null;
    try {
      if (account) {
      SAVE_KEY = window.KNG.Auth.getSaveKey(account.username);
      const rawSaved = localStorage.getItem(SAVE_KEY) || localStorage.getItem(SAVE_KEY + '_bak');
      const hasExistingSave = !!rawSaved;
      const saved = loadSave(); ensureDailyQuests(saved);
      const awInit = window.KNG.ActiveWorld;
      const ticketHero = (!hasExistingSave && awInit && awInit.starterHeroId && window.KNG.HEROES.some(h => h.id === awInit.starterHeroId))
        ? awInit.starterHeroId
        : null;
      const chosenHero = ticketHero || (state && state.player && state.player.heroId);
      state = Object.assign(saved, {
        time: 0, camX: saved.player.x, camY: saved.player.y,
        props: [], entities: [], eggs: [], chests: [], projectiles: [], fx: [], floaters: [], turrets: [],
        worldZonesState: {}, zoneInitialized: false,
        peers: {}, activeBoss: null, grabbedEntity: null, smokeTimer: 0, tameAuraTimer: 0,
        activePet: saved.pets.find(x => x.uid === saved.activePetUid) || saved.pets[0] || null,
        mounted: false, flying: false, autoHunt: false, portalCooldown: 0,
        isAdmin: !!(account.isAdmin || account.isGM),
        isGM: !!(account.isAdmin || account.isGM)
      });
      state.player.isAdmin = state.isAdmin;
      if (!saved.player.name || saved.player.name === 'Thợ Săn') state.player.name = account.isGuest ? 'Khách' : account.username;
      if (ticketHero) {
        state.player.heroId = ticketHero;
        state.unlockedHeroes = [ticketHero];
      } else if (chosenHero && window.KNG.HEROES.some(h => h.id === chosenHero)) {
        state.player.heroId = chosenHero;
        if (!saved.unlockedHeroes || saved.unlockedHeroes.length === 0) state.unlockedHeroes = [chosenHero];
      }
      const wsInit = getWorldSettings();
      state.settings = state.settings || {};
      state.settings.wildMaxLevel = wsInit.wildMaxLevel;
      if (window.KNG.ArkOverhaulV188 && window.KNG.ArkOverhaulV188.setDynamicWildMaxLevel) {
        window.KNG.ArkOverhaulV188.setDynamicWildMaxLevel(wsInit.wildMaxLevel, state);
      }
      if (window.KNG.getPlayerExpRequired) {
        state.player.maxExp = window.KNG.getPlayerExpRequired(state.player.lv || 1);
      }
      (state.pets || []).forEach(pt => window.KNG.Taming.ensurePetInventory && window.KNG.Taming.ensurePetInventory(pt));
      sanitizeSessionTimers(state);
      adminUnlocked = state.isAdmin;
      ensureLooseStonesInCurrentZone();
    }
    document.getElementById('title-screen').classList.add('hidden');
    recalcStats();
    if (state.player && state.player.lv === 1 && (state.player.exp || 0) === 0) {
      state.player.hp = state.player.maxHp;
      state.player.sta = state.player.maxSta;
      saveGame(true);
    }
    updateTrackerUI();
    window.KNG.onPartyExp = (amt, from) => {
      window.KNG._sharingExp = true; grantExp(amt); window.KNG._sharingExp = false;
      floater(state.player.x, state.player.y - 42, `+${amt} EXP (Tổ đội ${from})`, '#7ef2ff');
    };
    window.KNG.onTradeEvent = (kind, peerId, data) => {
      const mp = window.KNG.MP;
      const peerObj = (state.peers && state.peers[peerId]) || { name: (data && data.fromName) || 'Người chơi' };
      if (kind === 'invite') {
        if (confirm(`🤝 ${data.fromName || peerObj.name} muốn Giao Dịch vật phẩm với bạn. Đồng ý?`)) {
          mp.trade = { peerId, peerName: data.fromName || peerObj.name, myOffer: [], peerOffer: [], myLocked: false, peerLocked: false, myConfirmed: false, peerConfirmed: false };
          mp.sendToPeer(peerId, { type: 'trade_accept', fromName: state.player.name });
          openModal('trade');
        } else {
          mp.sendToPeer(peerId, { type: 'trade_decline', fromName: state.player.name });
        }
      } else if (kind === 'accept') {
        mp.trade = { peerId, peerName: data.fromName || peerObj.name, myOffer: [], peerOffer: [], myLocked: false, peerLocked: false, myConfirmed: false, peerConfirmed: false };
        toast(`🤝 ${mp.trade.peerName} đã đồng ý giao dịch!`, 'good');
        openModal('trade');
      } else if (kind === 'decline') {
        toast(`${data.fromName || 'Đối phương'} đã từ chối giao dịch.`, 'info');
      } else if (kind === 'update' && mp.trade && mp.trade.peerId === peerId) {
        mp.trade.peerOffer = data.offer || [];
        mp.trade.myLocked = false; mp.trade.peerLocked = false; mp.trade.myConfirmed = false; mp.trade.peerConfirmed = false;
        if (currentModal === 'trade') openModal('trade');
      } else if (kind === 'lock' && mp.trade && mp.trade.peerId === peerId) {
        mp.trade.peerLocked = !!data.locked;
        if (currentModal === 'trade') openModal('trade');
      } else if (kind === 'confirm' && mp.trade && mp.trade.peerId === peerId) {
        mp.trade.peerConfirmed = true;
        if (mp.trade.myConfirmed) executeTradeSwap();
        else toast(`${mp.trade.peerName} đã bấm Xác Nhận Giao Dịch!`, 'info');
      } else if (kind === 'cancel' && mp.trade && mp.trade.peerId === peerId) {
        mp.trade = null;
        toast('Giao dịch đã bị hủy.', 'info');
        if (currentModal === 'trade') closeModal();
      }
    };
    window.KNG.MP.onTribeUpdated = () => {
      saveGame(true);
      updateHUD();
      if (currentModal === 'tribe') openModal('tribe');
    };
    window.KNG.MP.initNetworkWatchers(state, () => updateHUD(), toast);
    enterZone(state.zoneId || 'camp', state.player.x, state.player.y);
    manualPaused = false; _wasLoopPaused = false; syncSinglePauseUI();
    running = true; lastTs = 0; requestAnimationFrame(loop);
    logChat(`[Hệ thống] Chào mừng ${state.isGM ? '[GM] ' : ''}${state.player.name}!`, 'sys');
    if (state.tribe && window.KNG.MP.netOnline) setTimeout(() => window.KNG.MP.autoConnectTribe(state, logChat, toast), 500);
    if (autoSaveTimer) clearInterval(autoSaveTimer);
    autoSaveTimer = setInterval(() => saveGame(true), 25000);
    } catch (err) {
      gameStarted = false;
      console.error('[startGame]', err);
      const ts = document.getElementById('title-screen'); if (ts) ts.classList.add('hidden');
      try { toast('Đã vào game (bỏ qua lỗi phụ: ' + (err && err.message || 'init') + ')', 'info'); } catch (_) {}
      if (!running) { running = true; lastTs = 0; requestAnimationFrame(loop); }
    }
  }

  function init() {
    if (_u143) {
      if (_u143.BootAndViewport) _u143.BootAndViewport.init();
      if (_u143.HudLayoutEditor) { _u143.HudLayoutEditor.applySavedLayout(); _u143.HudLayoutEditor.bindQuick6LongPress(); }
    }
    if (_p3 && _p3.Quick6ReorderController) _p3.Quick6ReorderController.init();
    window.KNG.Render.loadAssets();
    const saved = loadSave(); ensureDailyQuests(saved);
    state = Object.assign(saved, {
      time: 0, camX: saved.player.x, camY: saved.player.y,
      props: [], entities: [], eggs: [], chests: [], projectiles: [], fx: [], floaters: [], turrets: [],
      worldZonesState: {}, zoneInitialized: false,
      peers: {}, activeBoss: null, grabbedEntity: null, smokeTimer: 0, tameAuraTimer: 0,
      activePet: null, mounted: false, flying: false, autoHunt: false, buildMode: false, portalCooldown: 0, isGM: false
    });
    resize(); bindInputs();
    const strip = document.getElementById('title-hero-strip');
    const drawStrip = () => {
      strip.innerHTML = window.KNG.HEROES.map(h => `<div class="title-hero-opt ${state.player.heroId===h.id?'active':''}" data-th="${h.id}"><div style="font-size:18px">${h.icon}</div><strong>${h.name}</strong><span>${h.title}</span></div>`).join('');
      strip.querySelectorAll('[data-th]').forEach(el => el.onclick = () => { state.player.heroId = el.dataset.th; drawStrip(); });
    };
    drawStrip();

    // Mobile & Desktop Background Auto-Save (swipe home, lock screen, close tab)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && running) saveGame(true); });
    window.addEventListener('pagehide', () => { if (running) saveGame(true); });
    window.addEventListener('beforeunload', () => { if (running) saveGame(true); });

    // Auth Tabs wiring
    const authMsg = document.getElementById('auth-msg');
    const loginUserEl = document.getElementById('login-user');
    const loginPassEl = document.getElementById('login-pass');
    const loginRemEl = document.getElementById('login-remember');
    const savedCredsWrap = document.getElementById('saved-creds-wrap');

    const renderSavedCreds = () => {
      if (!savedCredsWrap || !window.KNG.Auth.getSavedCredentials) return;
      const list = window.KNG.Auth.getSavedCredentials();
      if (!list.length) { savedCredsWrap.classList.add('hidden'); savedCredsWrap.innerHTML = ''; return; }
      savedCredsWrap.classList.remove('hidden');
      savedCredsWrap.innerHTML = `<div class="saved-creds-label">Tài khoản đã lưu trên máy (chạm 1 lần để vào):</div><div class="saved-creds-list">` +
        list.map(c => `<div class="cred-chip ${c.isAdmin ? 'cred-gm' : ''}" data-cred-u="${escHtml(c.username)}"><span>${c.isAdmin ? '👑' : '👤'} ${escHtml(c.username)}</span><button type="button" class="cred-chip-del" data-cred-del="${escHtml(c.username)}" title="Xóa khỏi máy">×</button></div>`).join('') +
        `</div>`;
      savedCredsWrap.querySelectorAll('[data-cred-u]').forEach(ch => {
        ch.onclick = (ev) => {
          if (ev.target.dataset.credDel) return;
          const entry = list.find(x => x.username === ch.dataset.credU);
          if (!entry) return;
          loginUserEl.value = entry.username;
          loginPassEl.value = entry.password;
          const r = window.KNG.Auth.login(entry.username, entry.password);
          authMsg.textContent = r.msg;
          if (r.ok) {
            window.KNG.Auth.saveCredential(entry.username, entry.password, true);
            startGame(false, r.account);
          }
        };
      });
      savedCredsWrap.querySelectorAll('[data-cred-del]').forEach(btn => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          window.KNG.Auth.removeSavedCredential(btn.dataset.credDel);
          renderSavedCreds();
        };
      });
    };

    document.querySelectorAll('[data-authtab]').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('[data-authtab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ['login','register','reset'].forEach(t => document.getElementById('auth-panel-' + t).classList.toggle('hidden', t !== btn.dataset.authtab));
        authMsg.textContent = '';
      };
    });
    const doLoginSubmit = () => {
      const u = loginUserEl.value;
      const pw = loginPassEl.value;
      const rem = !!(loginRemEl && loginRemEl.checked);
      const r = window.KNG.Auth.login(u, pw);
      authMsg.textContent = r.msg;
      if (r.ok) {
        window.KNG.Auth.saveCredential(r.account.username, pw, rem);
        startGame(false, r.account);
      }
    };
    const loginForm = document.getElementById('auth-panel-login');
    if (loginForm) loginForm.addEventListener('submit', e => { e.preventDefault(); doLoginSubmit(); });
    const btnDoLogin = document.getElementById('btn-do-login');
    if (btnDoLogin) btnDoLogin.addEventListener('click', e => { e.preventDefault(); doLoginSubmit(); });
    document.getElementById('btn-do-register').onclick = () => {
      const ru = document.getElementById('reg-user').value;
      const rp = document.getElementById('reg-pass').value;
      const r = window.KNG.Auth.register(ru, rp, document.getElementById('reg-email').value);
      authMsg.textContent = r.msg;
      if (r.ok) {
        window.KNG.Auth.saveCredential(r.account.username, rp, true);
        alert(`ĐĂNG KÝ THÀNH CÔNG!\n\nHãy lưu lại MÃ KHÔI PHỤC 6 SỐ của bạn:\n👉 ${r.pin}\n(Dùng cùng Email để đặt lại mật khẩu khi Offline)`);
        startGame(false, r.account);
      }
    };
    document.getElementById('btn-do-reset').onclick = async () => {
      const r = await window.KNG.Auth.resetPassword(document.getElementById('rst-email').value, document.getElementById('rst-pin').value, document.getElementById('rst-newpass').value);
      authMsg.textContent = r.msg;
    };
    document.getElementById('btn-start-guest').onclick = () => {
      const r = window.KNG.Auth.loginGuest(); startGame(false, r.account);
    };

    // Autofill most recently remembered credential (works with eye toggle after manual logout)
    const savedCreds = window.KNG.Auth.getSavedCredentials ? window.KNG.Auth.getSavedCredentials() : [];
    if (savedCreds.length > 0) {
      loginUserEl.value = savedCreds[0].username;
      loginPassEl.value = savedCreds[0].password;
    }
    renderSavedCreds();

    // Wire mobile-safe SVG password/PIN eye toggles (prevent keyboard collapse)
    document.querySelectorAll('.pw-toggle').forEach(btn => {
      const doToggle = (ev) => {
        ev.preventDefault();
        const inp = document.getElementById(btn.dataset.pw);
        if (!inp) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.classList.toggle('shown', show);
      };
      btn.addEventListener('mousedown', doToggle);
      btn.addEventListener('touchstart', doToggle, { passive: false });
    });

    const btnInstallPwa = document.getElementById('btn-install-pwa');
    if (btnInstallPwa) btnInstallPwa.onclick = triggerPwaInstall;
    updatePwaInstallUI();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => {});

    // Persistent Auto-Login: resume previous session automatically without showing login screen!
    const prev = window.KNG.Auth.getSavedSession();
    if (prev && prev.username) {
      startGame(false, prev);
      const disp = prev.isGuest ? 'Khách' : (prev.isAdmin ? '[GM] ' + prev.username : prev.username);
      setTimeout(() => toast(`Đã tự động tiếp tục: ${disp}`, 'good'), 350);
    }
  }

  function inviteTrade(peerId, peerObj) {
    if (!peerId || !window.KNG.MP.netOnline) { toast('Cần kết nối Online P2P để giao dịch!', 'bad'); return; }
    window.KNG.MP.sendToPeer(peerId, { type: 'trade_invite', fromName: state.player.name });
    toast(`Đã gửi lời mời giao dịch tới ${(peerObj && peerObj.name) || 'người chơi'}!`, 'info');
  }

  function executeTradeSwap() {
    const tr = window.KNG.MP.trade;
    if (!tr) return;
    // Remove outgoing offer atomically
    (tr.myOffer || []).forEach(sl => {
      if (sl.kind === 'item') state.inv[sl.id] = Math.max(0, (state.inv[sl.id] || 0) - sl.qty);
      else if (sl.kind === 'weapon') {
        state.ownedWeapons = state.ownedWeapons.filter(id => id !== sl.id);
        if (state.player.weaponId === sl.id) state.player.weaponId = state.ownedWeapons[0] || 'fists';
      } else if (sl.kind === 'armor') {
        state.ownedArmors = state.ownedArmors.filter(id => id !== sl.id);
        if (state.player.armorId === sl.id) state.player.armorId = null;
      } else if (sl.kind === 'pet' && sl.pet) {
        if (state.activePet && state.activePet.uid === sl.pet.uid) { state.activePet = null; state.mounted = false; state.flying = false; }
        state.pets = state.pets.filter(pt => pt.uid !== sl.pet.uid);
      } else if (sl.kind === 'egg' && sl.eggIdx !== undefined) {
        if (state.incubating) state.incubating = state.incubating.filter((_, i) => i !== sl.eggIdx);
      }
    });
    // Grant incoming offer preserving rarity, enhancement +15, substats, pet data & fertilized eggs
    (tr.peerOffer || []).forEach(sl => {
      if (sl.kind === 'item') addItem(sl.id, sl.qty || 1);
      else if (sl.kind === 'weapon') {
        if (!state.ownedWeapons.includes(sl.id)) state.ownedWeapons.push(sl.id);
        if (sl.rarity) state.weaponRarities[sl.id] = sl.rarity;
        if (sl.enh) state.enhancements['w:' + sl.id] = Object.assign({ lv: 0, substats: [] }, sl.enh);
      } else if (sl.kind === 'armor') {
        if (!state.ownedArmors.includes(sl.id)) state.ownedArmors.push(sl.id);
        if (sl.rarity) state.armorRarities[sl.id] = sl.rarity;
        if (sl.enh) state.enhancements['a:' + sl.id] = Object.assign({ lv: 0, substats: [] }, sl.enh);
      } else if (sl.kind === 'pet' && sl.pet) {
        const cloned = JSON.parse(JSON.stringify(sl.pet));
        cloned.uid = 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 9999);
        state.pets.push(cloned);
      } else if (sl.kind === 'egg' && sl.egg) {
        state.incubating = state.incubating || [];
        state.incubating.push(JSON.parse(JSON.stringify(sl.egg)));
      }
    });
    recalcStats();
    window.KNG.MP.trade = null;
    saveGame(true);
    closeModal();
    updateHUD();
    toast(`✅ Giao dịch với ${tr.peerName} thành công! Đã lưu Save.`, 'good');
    logChat(`[Giao dịch] Hoàn tất trao đổi vật phẩm với ${tr.peerName}.`, 'sys');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();







