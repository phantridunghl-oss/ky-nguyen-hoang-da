window.KNG = window.KNG || {};

(function() {
  const SAVE_KEY = 'kng_ky_uc_thep_save';
  const SAVE_VERSION = 1;
  const MAX_PLAYER_LEVEL = 100;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const avatarCanvas = document.getElementById('hero-avatar-canvas');
  const miniCanvas = document.getElementById('minimap-canvas');

  let state = null;
  let running = false;
  let lastTs = 0;
  let frameAccum = 0;
  let fpsCount = 0, fpsTimer = 0, curFps = 60;
  let keys = {};
  let joy = { active: false, dx: 0, dy: 0, id: null };
  let attackHold = false;
  let autoAttackCd = 0;
  let selectedBuildType = 'wood_wall';
  let adminUnlocked = false;
  let currentModal = null;

  function defaultSave() {
    return {
      version: SAVE_VERSION,
      player: {
        name: 'Thợ Săn',
        heroId: 'kael',
        lv: 1,
        exp: 0,
        maxExp: 100,
        statPts: 0,
        stats: { hp: 0, atk: 0, def: 0, spd: 0, sta: 0 },
        hp: 150, maxHp: 150,
        sta: 100, maxSta: 100,
        shield: 0,
        gold: 150,
        score: 0,
        x: 700, y: 640,
        vx: 0, vy: 0,
        faceX: 1,
        aimAngle: 0,
        weaponId: 'bone_spear',
        armorId: null,
        qCd: 0,
        atkCd: 0,
        dashCd: 0,
        speedBuff: 0
      },
      zoneId: 'camp',
      ownedWeapons: ['bone_spear', 'bow', 'tranq_gun'],
      ownedArmors: [],
      inv: {
        wood: 15, stone: 12, hide: 6, bone: 4, berry: 6, meat: 5,
        ammo: 25, tranq_dart: 15, emp_cell: 8, capsule: 4
      },
      pets: [],
      activePetUid: null,
      incubating: [], // { creatureId, endsAt, elem }
      builds: {}, // zoneId -> [{type,x,y}]
      openedChests: {},
      bestiary: {}, // creatureId -> { seen, killed, tamed, elements: [] }
      redeemedCodes: [],
      attendance: { day: 0, lastClaim: '' },
      dailyQuests: null,
      settings: { quality: 'high', fps30: false }
    };
  }

  function ensureDailyQuests(s) {
    const today = new Date().toISOString().slice(0, 10);
    if (!s.dailyQuests || s.dailyQuests.date !== today) {
      s.dailyQuests = {
        date: today,
        list: [
          { id: 'hunt', title: 'Săn 5 sinh vật hoang dã', prog: 0, goal: 5, rewardGold: 150, rewardExp: 180, claimed: false },
          { id: 'chest', title: 'Mở 1 Rương Báu cổ đại', prog: 0, goal: 1, rewardGold: 180, rewardExp: 200, claimed: false },
          { id: 'craft', title: 'Chế tạo 2 vật phẩm', prog: 0, goal: 2, rewardGold: 120, rewardExp: 140, claimed: false }
        ]
      };
    }
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultSave();
      const base = defaultSave();
      // Safe migration preserving newer fields
      const merged = Object.assign(base, parsed);
      merged.player = Object.assign(base.player, parsed.player || {});
      merged.player.stats = Object.assign(base.player.stats, (parsed.player && parsed.player.stats) || {});
      merged.inv = Object.assign({}, base.inv, parsed.inv || {});
      merged.settings = Object.assign(base.settings, parsed.settings || {});
      merged.version = SAVE_VERSION;
      return merged;
    } catch (e) {
      return defaultSave();
    }
  }

  function saveGame(silent) {
    if (!state) return;
    const data = {
      version: SAVE_VERSION,
      player: state.player,
      zoneId: state.zoneId,
      ownedWeapons: state.ownedWeapons,
      ownedArmors: state.ownedArmors,
      inv: state.inv,
      pets: state.pets,
      activePetUid: state.activePet ? state.activePet.uid : null,
      incubating: state.incubating,
      builds: state.builds,
      openedChests: state.openedChests,
      bestiary: state.bestiary,
      redeemedCodes: state.redeemedCodes,
      attendance: state.attendance,
      dailyQuests: state.dailyQuests,
      settings: state.settings
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      if (!silent) toast('Đã lưu tiến trình!', 'good');
    } catch (e) {
      if (!silent) toast('Không thể lưu (bộ nhớ đầy).', 'bad');
    }
  }

  function recalcStats() {
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    const armor = window.KNG.ARMORS.find(a => a.id === p.armorId);
    const oldMax = p.maxHp || 150;
    p.maxHp = 120 + (p.lv - 1) * 18 + hero.baseBonus.hp + p.stats.hp * 25 + (armor ? armor.hp : 0);
    p.maxSta = 100 + (p.lv - 1) * 3 + hero.baseBonus.sta + p.stats.sta * 12;
    p.atk = 10 + (p.lv - 1) * 3 + hero.baseBonus.atk + p.stats.atk * 5;
    p.def = 2 + (p.lv - 1) * 1 + hero.baseBonus.def + p.stats.def * 3 + (armor ? armor.def : 0);
    p.spd = 205 + hero.baseBonus.spd * 7 + p.stats.spd * 8;
    if (p.maxHp > oldMax) p.hp += (p.maxHp - oldMax);
    p.hp = Math.min(p.hp, p.maxHp);
    p.sta = Math.min(p.sta, p.maxSta);
  }

  function toast(msg, kind) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3100);
  }

  function logChat(text, kind) {
    const log = document.getElementById('chat-log');
    if (!log) return;
    const d = document.createElement('div');
    d.className = 'chat-line ' + (kind || '');
    d.textContent = text;
    log.appendChild(d);
    while (log.children.length > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
    const badge = document.getElementById('chat-badge');
    if (badge) badge.textContent = String(log.children.length);
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color: color || '#fff', life: 0.9, maxLife: 0.9, vy: -34 });
  }

  function grantExp(amount) {
    const ev = window.KNG.MP.getActiveEvent();
    const bonus = (ev && ev.id === 'x2_exp') ? 2 : 1;
    const total = Math.round(amount * bonus);
    const p = state.player;
    p.exp += total;
    p.score += total;
    while (p.exp >= p.maxExp) {
      p.exp -= p.maxExp;
      p.lv += 1;
      p.statPts += (p.lv <= MAX_PLAYER_LEVEL ? 3 : 2);
      p.maxExp = Math.round(100 * Math.pow(1.14, Math.min(p.lv, 110) - 1));
      recalcStats();
      p.hp = p.maxHp; p.sta = p.maxSta;
      toast(`🎉 Lên Cấp Lv.${p.lv}! (+${p.lv <= MAX_PLAYER_LEVEL ? 3 : 2} điểm chỉ số)`, 'good');
      logChat(`[Thế giới] ${p.name} đạt cấp độ Lv.${p.lv}!`, 'sys');
    }
    if (state.activePet) {
      window.KNG.Taming.grantPetExp(state.activePet, Math.round(total * 0.7), toast);
    }
  }

  function addItem(id, qty) {
    qty = qty || 1;
    state.inv[id] = (state.inv[id] || 0) + qty;
  }

  function progressQuest(id, amt) {
    if (!state.dailyQuests) return;
    const q = state.dailyQuests.list.find(x => x.id === id);
    if (!q || q.claimed || q.prog >= q.goal) return;
    q.prog = Math.min(q.goal, q.prog + (amt || 1));
    if (q.prog >= q.goal) toast(`📜 Hoàn thành nhiệm vụ: ${q.title}!`, 'good');
    updateTrackerUI();
  }

  function updateBestiary(creatureId, field, elem) {
    if (!state.bestiary[creatureId]) {
      state.bestiary[creatureId] = { seen: 0, killed: 0, tamed: 0, elements: [] };
    }
    state.bestiary[creatureId][field] = (state.bestiary[creatureId][field] || 0) + 1;
    if (elem && !state.bestiary[creatureId].elements.includes(elem)) {
      state.bestiary[creatureId].elements.push(elem);
    }
  }

  function addTamedPet(spec, lv, element, methodLabel) {
    const pet = window.KNG.Taming.createPetRecord(spec, lv, element);
    pet.x = state.player.x + 40; pet.y = state.player.y + 20;
    state.pets.push(pet);
    if (!state.activePet) state.activePet = pet;
    updateBestiary(spec.id, 'tamed', element);
    toast(`✅ Đã thuần hóa ${pet.name} (${methodLabel})!`, 'good');
    logChat(`[Thuần hóa] ${spec.name} gia nhập đội hình!`, 'sys');
    saveGame(true);
  }

  function isInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function isOnBridge(zone, x, y) {
    return (zone.bridges || []).some(b => isInRect(x, y, b));
  }

  function isInWater(zone, x, y) {
    if (isOnBridge(zone, x, y)) return false;
    return (zone.rivers || []).some(r => isInRect(x, y, r));
  }

  function isOnSkyVoid(zone, x, y) {
    if (!zone.isSky) return false;
    if (isOnBridge(zone, x, y)) return false;
    return !(zone.islands || []).some(i => isInRect(x, y, i));
  }

  function buildPropsForZone(zone) {
    const props = [];
    const flowers = [];
    const seedBase = zone.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    let seed = seedBase * 137;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    const count = zone.isCave ? 18 : zone.id === 'camp' ? 24 : 72;
    const floraList = zone.flora && zone.flora.length ? zone.flora : ['rock'];
    for (let i = 0; i < count; i++) {
      const x = 90 + rand() * (zone.width - 180);
      const y = 90 + rand() * (zone.height - 180);
      if (isInWater(zone, x, y) || isOnSkyVoid(zone, x, y)) continue;
      if (zone.id === 'camp' && x > 320 && x < 1100 && y > 280 && y < 860) continue;
      if ((zone.portals || []).some(pt => Math.hypot(pt.x - x, pt.y - y) < 110)) continue;
      const kind = (rand() < 0.18 || zone.isCave) ? 'rock' : floraList[Math.floor(rand() * floraList.length)];
      props.push({ x, y, kind });
    }
    if (!zone.isCave) {
      const fColors = ['#ff85b3', '#ffe169', '#8cd3ff', '#ffffff', '#ff9d5c'];
      for (let i = 0; i < 65; i++) {
        const x = 60 + rand() * (zone.width - 120);
        const y = 60 + rand() * (zone.height - 120);
        if (isInWater(zone, x, y) || isOnSkyVoid(zone, x, y)) continue;
        flowers.push({ x, y, c: fColors[Math.floor(rand() * fColors.length)] });
      }
    }
    zone.flowers = flowers;
    return props;
  }

  function spawnEntitiesForZone(zone) {
    const ents = [];
    const eggs = [];
    if (!zone.creatures || zone.creatures.length === 0) return { ents, eggs };
    const ev = window.KNG.MP.getActiveEvent();
    const elemChance = (ev && ev.id === 'elem_storm') ? 0.5 : 0.2;
    const total = zone.isCave ? 9 : 20;

    for (let i = 0; i < total; i++) {
      const cid = zone.creatures[i % zone.creatures.length];
      const spec = window.KNG.CREATURE_MAP[cid];
      if (!spec) continue;
      let x = 180 + Math.random() * (zone.width - 360);
      let y = 180 + Math.random() * (zone.height - 360);

      // Put water creatures inside water if available
      if (spec.habitat === 'water' && zone.rivers && zone.rivers.length > 0) {
        const rv = zone.rivers[Math.floor(Math.random() * zone.rivers.length)];
        x = rv.x + 40 + Math.random() * Math.max(40, rv.w - 80);
        y = rv.y + 40 + Math.random() * Math.max(40, rv.h - 80);
      } else if (spec.habitat === 'land') {
        if (isInWater(zone, x, y) || isOnSkyVoid(zone, x, y)) {
          x = zone.width / 2 + (Math.random() - 0.5) * 320;
          y = zone.height / 2 + (Math.random() - 0.5) * 320;
        }
      }

      const lv = Math.round(spec.lvMin + Math.random() * (spec.lvMax - spec.lvMin));
      const isBaby = spec.method === 'baby' && Math.random() < 0.4;
      let element = null;
      if (Math.random() < elemChance) {
        const eKeys = Object.keys(window.KNG.ELEMENTS);
        element = (zone.elementBias && Math.random() < 0.65) ? zone.elementBias : eKeys[Math.floor(Math.random() * eKeys.length)];
      }
      const mult = 1 + (lv - 1) * 0.1 + (element ? 0.28 : 0) - (isBaby ? 0.35 : 0);
      const maxHp = Math.max(30, Math.round(spec.hp * mult));
      ents.push({
        id: 'ent_' + i + '_' + Date.now(),
        spec, creatureId: spec.id,
        name: (element ? window.KNG.ELEMENTS[element].name + ' ' : '') + spec.name,
        habitat: spec.habitat, mecha: !!spec.mecha, element, isBaby,
        lv, hp: maxHp, maxHp, atk: Math.round(spec.atk * mult), spd: spec.spd,
        x, y, homeX: x, homeY: y, faceX: 1, seed: Math.random() * 6,
        scale: isBaby ? 0.72 : 1.0,
        torpor: 0, emp: 0, sleeping: false, hackable: false, tameProg: 0,
        poisonTimer: 0, slowTimer: 0, atkCd: 0, wanderT: Math.random() * 2, wx: 0, wy: 0, dead: false
      });
      updateBestiary(spec.id, 'seen', element);

      // Spawn wild stealable egg for egg-tame species
      if (spec.method === 'egg' && eggs.length < 3 && Math.random() < 0.55) {
        eggs.push({ zoneId: zone.id, creatureId: spec.id, x: x + 28, y: y + 18, color: spec.accent });
      }
    }
    return { ents, eggs };
  }

  function enterZone(zoneId, tx, ty) {
    const zone = window.KNG.ZONES[zoneId];
    if (!zone) return;
    const ov = document.getElementById('fade-overlay');
    const zt = document.getElementById('fade-zone-title');
    if (zt) zt.textContent = zone.name;
    if (ov) ov.classList.add('active');

    setTimeout(() => {
      state.zoneId = zoneId;
      state.player.x = tx !== undefined ? tx : (zone.spawnX || zone.width / 2);
      state.player.y = ty !== undefined ? ty : (zone.spawnY || zone.height / 2);
      state.camX = state.player.x; state.camY = state.player.y;
      state.props = buildPropsForZone(zone);
      const sp = spawnEntitiesForZone(zone);
      state.entities = sp.ents;
      state.eggs = sp.eggs;
      state.projectiles = [];
      state.fx = [];
      state.floaters = [];
      state.activeBoss = null;
      if (state.activePet) { state.activePet.x = state.player.x + 36; state.activePet.y = state.player.y + 12; }
      // Refresh chests list for opened states
      state.chests = window.KNG.CHEST_SPAWNS.map((c, idx) => Object.assign({}, c, {
        key: `${c.zoneId}_${idx}`,
        opened: !!state.openedChests[`${c.zoneId}_${idx}`]
      }));
      updateHUD();
      if (ov) ov.classList.remove('active');
    }, 220);
  }

  function getWeapon() {
    return window.KNG.WEAPONS.find(w => w.id === state.player.weaponId) || window.KNG.WEAPONS[0];
  }

  function damageEntity(ent, rawDmg, opts) {
    opts = opts || {};
    if (ent.dead) return;
    let dmg = Math.max(1, Math.round(rawDmg));
    if (opts.crit) { dmg = Math.round(dmg * 1.9); }
    ent.hp -= dmg;
    floater(ent.x, ent.y - 30, (opts.crit ? 'CRIT ' : '') + '-' + dmg, opts.color || (opts.crit ? '#ffe14a' : '#fff'));

    if (opts.torpor && !ent.mecha && ent.spec.method === 'tranq') {
      ent.torpor = Math.min(100, (ent.torpor || 0) + opts.torpor);
      if (ent.torpor >= 100 && !ent.sleeping) {
        ent.sleeping = true;
        floater(ent.x, ent.y - 46, '💤 ĐÃ NGỦ!', '#d48aff');
      }
    }
    if (opts.emp && ent.mecha) {
      ent.emp = Math.min(100, (ent.emp || 0) + opts.emp);
      if (ent.emp >= 100 && !ent.hackable) {
        ent.hackable = true;
        floater(ent.x, ent.y - 46, '⚡ VÔ HIỆU HÓA!', '#2ae8ff');
      }
    }
    if (opts.elem === 'poison') ent.poisonTimer = 4;
    if (opts.elem === 'ice') ent.slowTimer = 3.5;

    if (ent.hp <= 0) {
      ent.dead = true;
      state.fx.push({ x: ent.x, y: ent.y, r: 44, color: ent.element ? window.KNG.ELEMENTS[ent.element].color : '#ffe169', life: 0.35, maxLife: 0.35 });
      const expGain = ent.isBoss ? ent.spec.exp : Math.round(ent.spec.exp * (1 + ent.lv * 0.06));
      grantExp(expGain);
      const goldGain = ent.isBoss ? 800 : Math.round(12 + ent.lv * 3);
      state.player.gold += goldGain;
      floater(ent.x, ent.y - 48, `+${expGain} EXP +${goldGain}G`, '#ffe666');

      const ev = window.KNG.MP.getActiveEvent();
      Object.entries(ent.spec.drops || {}).forEach(([k, v]) => addItem(k, v));
      if (ev && ev.id === 'mecha_march') addItem('tech_scrap', 2);
      if (ent.element) addItem('crystal', 1);

      if (ent.isBoss) {
        toast(`🏆 ĐÃ HẠ GỤC SIÊU BOSS: ${ent.name}!`, 'good');
        logChat(`[Chiến công] Hạ gục Siêu Boss ${ent.name}!`, 'sys');
        state.player.score += 1500;
        state.activeBoss = null;
      } else {
        updateBestiary(ent.creatureId, 'killed', ent.element);
        progressQuest('hunt', 1);
      }
    }
  }

  function performAttack() {
    const p = state.player;
    if (p.atkCd > 0) return;
    const w = getWeapon();
    if (w.ammo && (state.inv[w.ammo] || 0) <= 0) {
      toast(`Hết ${window.KNG.ITEMS[w.ammo].name}! Hãy chế tạo thêm.`, 'bad');
      p.atkCd = 0.35;
      return;
    }
    if (w.ammo) state.inv[w.ammo] -= 1;
    p.atkCd = w.cd;

    const ang = p.aimAngle;
    const baseDmg = p.atk + w.dmg;

    if (w.mode === 'melee') {
      state.fx.push({ x: p.x + Math.cos(ang) * 28, y: p.y + Math.sin(ang) * 28, r: w.range, color: w.color, life: 0.22, maxLife: 0.22 });
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) <= w.range + 22 * (e.scale || 1)) {
          damageEntity(e, baseDmg, { elem: w.elem, color: w.color });
        }
      });
    } else if (w.mode === 'spread') {
      for (let i = 0; i < (w.pellets || 5); i++) {
        const a = ang + (i - 2) * 0.14;
        state.projectiles.push({
          x: p.x, y: p.y - 10, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed,
          life: w.range / w.speed, dmg: baseDmg * 0.7, color: w.color, radius: 4
        });
      }
    } else {
      state.projectiles.push({
        x: p.x, y: p.y - 10, vx: Math.cos(ang) * w.speed, vy: Math.sin(ang) * w.speed,
        life: w.range / w.speed, dmg: baseDmg, color: w.color, radius: w.mode === 'harpoon' ? 6 : 5,
        elem: w.elem, torpor: w.torpor, emp: w.emp, crit: w.crit && Math.random() < w.crit,
        harpoon: w.mode === 'harpoon'
      });
    }
  }

  function performSkillQ() {
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    if (p.qCd > 0) return;
    p.qCd = hero.skillCd;
    toast(`⚡ ${hero.skillName}!`, 'info');

    if (hero.skillType === 'whirlwind') {
      state.fx.push({ x: p.x, y: p.y, r: 120, color: '#ffd866', life: 0.45, maxLife: 0.45 });
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 130) {
          damageEntity(e, p.atk * 2.8 + 30, { crit: true, color: '#ffe14a' });
        }
      });
    } else if (hero.skillType === 'arrow_fan') {
      p.speedBuff = 3.2;
      for (let i = -3; i <= 3; i++) {
        const a = p.aimAngle + i * 0.16;
        state.projectiles.push({ x: p.x, y: p.y - 10, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, life: 0.75, dmg: p.atk * 1.9 + 18, color: '#8dff75', radius: 5 });
      }
    } else if (hero.skillType === 'emp_nova') {
      p.shield = Math.max(p.shield, Math.round(p.maxHp * 0.35));
      state.fx.push({ x: p.x, y: p.y, r: 155, color: '#2ae8ff', life: 0.5, maxLife: 0.5 });
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 165) {
          damageEntity(e, p.atk * 2.1 + 25, { emp: 55, color: '#2ae8ff' });
        }
      });
    } else if (hero.skillType === 'element_storm') {
      state.fx.push({ x: p.x, y: p.y, r: 165, color: '#d97aff', life: 0.55, maxLife: 0.55 });
      state.entities.forEach(e => {
        if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 175) {
          damageEntity(e, p.atk * 2.5 + 32, { elem: 'ice', color: '#ff8ef5' });
          e.poisonTimer = 4;
        }
      });
    }
  }

  function performDash() {
    const p = state.player;
    if (p.dashCd > 0 || p.sta < 18) return;
    p.sta -= 18; p.dashCd = 0.85;
    const dx = Math.cos(p.aimAngle), dy = Math.sin(p.aimAngle);
    p.x += dx * 95; p.y += dy * 95;
    state.fx.push({ x: p.x, y: p.y, r: 28, color: '#aef7ff', life: 0.25, maxLife: 0.25 });
  }

  function switchWeapon() {
    if (state.ownedWeapons.length <= 1) return;
    const idx = state.ownedWeapons.indexOf(state.player.weaponId);
    state.player.weaponId = state.ownedWeapons[(idx + 1) % state.ownedWeapons.length];
    const w = getWeapon();
    toast(`Đổi vũ khí: ${w.icon} ${w.name}`, 'info');
    updateHUD();
  }

  function toggleMount() {
    if (!state.activePet) { toast('Chưa có thú thuần hóa! Hãy bắt hoặc ấp trứng trước.', 'bad'); return; }
    if (!state.activePet.saddle) {
      const res = window.KNG.Taming.equipSaddle(state.activePet, state);
      toast(res.msg, res.ok ? 'good' : 'bad');
      if (!res.ok) return;
    }
    state.mounted = !state.mounted;
    if (!state.mounted) state.flying = false;
    toast(state.mounted ? `🐎 Đang cưỡi ${state.activePet.name}!` : 'Đã xuống thú.', 'info');
    updateHUD();
  }

  function toggleFly() {
    if (!state.mounted || !state.activePet || state.activePet.habitat !== 'air') {
      toast('Cần cưỡi Thú Bay có Yên Bay để cất cánh!', 'bad');
      return;
    }
    state.flying = !state.flying;
    toast(state.flying ? '🪽 Đã cất cánh! Bay tự do qua vách núi & Quần Đảo Bay!' : 'Đã hạ cánh.', 'info');
    updateHUD();
  }

  function summonBoss(bossId) {
    const spec = window.KNG.BOSSES[bossId];
    if (!spec) return;
    const ent = {
      id: 'boss_' + Date.now(), spec, creatureId: spec.id,
      name: spec.name, habitat: spec.shape === 'bird' ? 'air' : spec.shape === 'aqua' ? 'water' : 'land',
      mecha: !!spec.mecha, element: spec.elem, isBoss: true, isBaby: false,
      lv: spec.lv, hp: spec.hp, maxHp: spec.hp, atk: spec.atk, spd: spec.spd,
      x: state.player.x + 120, y: state.player.y - 120, homeX: state.player.x, homeY: state.player.y,
      faceX: -1, seed: 1, scale: spec.scale, torpor: 0, emp: 0, atkCd: 1, dead: false
    };
    state.entities.push(ent);
    state.activeBoss = ent;
    toast(`⚠️ SIÊU BOSS ĐÃ XUẤT HIỆN: ${spec.name}!`, 'bad');
    logChat(`[SỰ KIỆN] Siêu Boss ${spec.name} thức tỉnh!`, 'sys');
  }

  function interactE() {
    const p = state.player;
    const zone = window.KNG.ZONES[state.zoneId];

    // 1. Structures (Forge, Incubator, Hero Pedestal)
    for (const st of (zone.structures || [])) {
      if (st.interact && Math.hypot(st.x - p.x, st.y - p.y) < 95) {
        openModal(st.interact);
        return;
      }
    }
    // 2. Treasure Chests
    for (const ch of state.chests) {
      if (ch.zoneId === state.zoneId && !ch.opened && Math.hypot(ch.x - p.x, ch.y - p.y) < 72) {
        ch.opened = true; state.openedChests[ch.key] = true;
        const gold = ch.tier === 'gold' ? 400 : ch.tier === 'silver' ? 220 : 120;
        p.gold += gold;
        addItem('crystal', ch.tier === 'gold' ? 5 : 2);
        addItem('alloy', ch.tier === 'gold' ? 4 : 1);
        addItem('capsule', ch.tier === 'gold' ? 2 : 1);
        let msg = `Mở rương ${ch.tier.toUpperCase()}: +${gold}G`;
        if (ch.seal) {
          addItem(ch.seal, 1);
          msg += ` + ${window.KNG.ITEMS[ch.seal].icon} ${window.KNG.ITEMS[ch.seal].name}!`;
        }
        toast(msg, 'good');
        progressQuest('chest', 1);
        saveGame(true);
        return;
      }
    }
    // 3. Wild Stealable Eggs
    for (let i = state.eggs.length - 1; i >= 0; i--) {
      const eg = state.eggs[i];
      if (eg.zoneId === state.zoneId && Math.hypot(eg.x - p.x, eg.y - p.y) < 64) {
        const sp = window.KNG.CREATURE_MAP[eg.creatureId];
        state.eggs.splice(i, 1);
        state.incubating.push({ creatureId: eg.creatureId, endsAt: Date.now() + 18000 });
        toast(`🥚 Đã trộm trứng ${sp.name}! Đưa về Lò Ấp Trứng tại Doanh Trại (chín sau 18s).`, 'good');
        return;
      }
    }
    // 4. Seal Gates
    for (const gate of window.KNG.SEAL_GATES) {
      if (gate.zoneId === state.zoneId && Math.hypot(gate.x - p.x, gate.y - p.y) < 95) {
        openModal('seal_gate', gate);
        return;
      }
    }
    // 5. Tame Wild Creature (Baby / Tranquilized / EMP-disabled Mecha)
    for (const e of state.entities) {
      if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 88) {
        if (window.KNG.Taming.interactWild(e, state, { toast, floater, addTamedPet })) return;
      }
    }
    // 6. Portals
    for (const pt of (zone.portals || [])) {
      if (Math.hypot(pt.x - p.x, pt.y - p.y) < 75) {
        enterZone(pt.target, pt.tx, pt.ty);
        return;
      }
    }
    toast('Không có gì để tương tác ở gần đây.', 'info');
  }

  function updateHUD() {
    const p = state.player;
    const hero = window.KNG.HEROES.find(h => h.id === p.heroId) || window.KNG.HEROES[0];
    document.getElementById('hud-hero-name').textContent = p.name;
    document.getElementById('hud-lv').textContent = 'Lv.' + p.lv;
    document.getElementById('hud-hero-realm').textContent = window.KNG.getRealmName(p.lv);
    document.getElementById('bar-hp').style.width = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100)) + '%';
    document.getElementById('txt-hp').textContent = `${Math.round(p.hp)}/${p.maxHp}`;
    document.getElementById('bar-sta').style.width = Math.max(0, Math.min(100, (p.sta / p.maxSta) * 100)) + '%';
    document.getElementById('txt-sta').textContent = `${Math.round(p.sta)}/${p.maxSta}`;
    document.getElementById('bar-exp').style.width = Math.max(0, Math.min(100, (p.exp / p.maxExp) * 100)) + '%';
    document.getElementById('txt-exp').textContent = `${Math.round(p.exp)}/${p.maxExp}`;

    const zone = window.KNG.ZONES[state.zoneId];
    document.getElementById('hud-zone-name').textContent = zone ? zone.name : state.zoneId;
    document.getElementById('hud-coords').textContent = `${Math.round(p.x)}, ${Math.round(p.y)}`;
    document.getElementById('minimap-zone-tag').textContent = zone ? zone.code : '';
    document.getElementById('hud-fps').textContent = `${curFps}FPS`;

    const w = getWeapon();
    document.getElementById('eq-weapon-icon').textContent = w.icon;
    document.getElementById('eq-weapon-name').textContent = w.name;
    document.getElementById('eq-ammo').textContent = w.ammo ? (state.inv[w.ammo] || 0) : '∞';

    const cdPct = p.qCd > 0 ? Math.min(100, (p.qCd / hero.skillCd) * 100) : 0;
    document.getElementById('skill-q-cd').style.height = cdPct + '%';

    document.getElementById('btn-mount').classList.toggle('active', !!state.mounted);
    const canFly = state.mounted && state.activePet && state.activePet.habitat === 'air';
    document.getElementById('btn-fly').classList.toggle('hidden', !canFly);
    document.getElementById('btn-fly').classList.toggle('active', !!state.flying);
    document.getElementById('btn-autohunt').classList.toggle('active', !!state.autoHunt);

    const ev = window.KNG.MP.getActiveEvent();
    const evEl = document.getElementById('hud-event-banner');
    if (ev) { evEl.classList.remove('hidden'); evEl.textContent = '⚡ ' + ev.name; }

    const bWrap = document.getElementById('boss-bar-wrap');
    if (state.activeBoss && !state.activeBoss.dead) {
      bWrap.classList.remove('hidden');
      document.getElementById('boss-name').textContent = state.activeBoss.name;
      document.getElementById('boss-hp-text').textContent = `${Math.round(state.activeBoss.hp)} / ${state.activeBoss.maxHp}`;
      document.getElementById('boss-hp-fill').style.width = Math.max(0, (state.activeBoss.hp / state.activeBoss.maxHp) * 100) + '%';
    } else {
      bWrap.classList.add('hidden');
    }

    window.KNG.Render.drawHeroAvatar(avatarCanvas, hero);
  }

  function updateTrackerUI() {
    const body = document.getElementById('tracker-body');
    if (!body || !state.dailyQuests) return;
    body.innerHTML = state.dailyQuests.list.map(q =>
      `<div class="tracker-row ${q.prog >= q.goal ? 'done' : ''}"><span>${q.title}</span><span>${q.prog}/${q.goal}</span></div>`
    ).join('');
  }

  function step(dt) {
    state.time += dt;
    const p = state.player;
    const zone = window.KNG.ZONES[state.zoneId];

    // Cooldowns & Regen
    if (p.qCd > 0) p.qCd = Math.max(0, p.qCd - dt);
    if (p.atkCd > 0) p.atkCd = Math.max(0, p.atkCd - dt);
    if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
    if (p.speedBuff > 0) p.speedBuff = Math.max(0, p.speedBuff - dt);
    p.sta = Math.min(p.maxSta, p.sta + 14 * dt);

    // Campfire healing
    (state.builds[state.zoneId] || []).forEach(b => {
      if (b.type === 'campfire' && Math.hypot(b.x - p.x, b.y - p.y) < 95) {
        p.hp = Math.min(p.maxHp, p.hp + 12 * dt);
      }
      if (b.type === 'turret') {
        b.cd = (b.cd || 0) - dt;
        if (b.cd <= 0) {
          const tgt = state.entities.find(e => !e.dead && Math.hypot(e.x - b.x, e.y - b.y) < 260);
          if (tgt) {
            b.cd = 0.85;
            const a = Math.atan2(tgt.y - b.y, tgt.x - b.x);
            state.projectiles.push({ x: b.x, y: b.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 0.6, dmg: 24 + p.lv * 1.2, color: '#2ae8ff', radius: 4 });
          }
        }
      }
    });

    // Movement input
    let ix = 0, iy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    if (joy.active) { ix = joy.dx; iy = joy.dy; }

    // Auto-Hunt AI
    if (state.autoHunt && Math.abs(ix) < 0.05 && Math.abs(iy) < 0.05) {
      let best = null, bestD = 9999;
      state.entities.forEach(e => {
        if (e.dead || e.sleeping || e.hackable) return;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestD) { bestD = d; best = e; }
      });
      if (best) {
        p.aimAngle = Math.atan2(best.y - p.y, best.x - p.x);
        p.faceX = best.x >= p.x ? 1 : -1;
        const w = getWeapon();
        if (bestD > Math.min(w.range * 0.78, 220)) {
          ix = Math.cos(p.aimAngle); iy = Math.sin(p.aimAngle);
        } else {
          performAttack();
        }
      }
    }

    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; }
    const mountBoost = state.mounted ? (state.flying ? 1.65 : 1.42) : 1.0;
    const spd = p.spd * mountBoost * (p.speedBuff > 0 ? 1.35 : 1);
    p.vx = ix * spd; p.vy = iy * spd;
    if (Math.abs(ix) > 0.1) p.faceX = ix > 0 ? 1 : -1;
    if (len > 0.15 && !state.autoHunt) p.aimAngle = Math.atan2(iy, ix);

    const nx = Math.max(32, Math.min(zone.width - 32, p.x + p.vx * dt));
    const ny = Math.max(32, Math.min(zone.height - 32, p.y + p.vy * dt));
    const canSwim = state.mounted && state.activePet && state.activePet.habitat === 'water';
    const blockedWater = !state.flying && !canSwim && isInWater(zone, nx, ny);
    const blockedSky = !state.flying && isOnSkyVoid(zone, nx, ny);
    if (!blockedWater && !blockedSky) { p.x = nx; p.y = ny; }

    // Camera smooth follow
    state.camX += (p.x - state.camX) * Math.min(1, dt * 8);
    state.camY += (p.y - state.camY) * Math.min(1, dt * 8);

    // Attack hold
    if (attackHold) performAttack();

    // Active companion pet follow + assist
    if (state.activePet && !state.mounted) {
      const pet = state.activePet;
      const dx = p.x - 42 - pet.x, dy = p.y + 18 - pet.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) { pet.x += (dx / d) * pet.spd * dt; pet.y += (dy / d) * pet.spd * dt; }
      autoAttackCd -= dt;
      if (autoAttackCd <= 0) {
        const tgt = state.entities.find(e => !e.dead && !e.sleeping && Math.hypot(e.x - pet.x, e.y - pet.y) < 140);
        if (tgt) { autoAttackCd = 1.1; damageEntity(tgt, pet.atk, { color: '#7cffb2' }); }
      }
    }

    // Entities AI
    state.entities.forEach(e => {
      if (e.dead) return;
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.hp -= 8 * dt;
        if (e.hp <= 0) damageEntity(e, 1);
      }
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.sleeping || e.hackable) return;

      const d = Math.hypot(p.x - e.x, p.y - e.y);
      const sp = e.spd * (e.slowTimer > 0 ? 0.55 : 1);
      const aggro = e.isBoss ? 520 : 210;
      if (d < aggro && !zone.safeZone && !state.flying) {
        const a = Math.atan2(p.y - e.y, p.x - e.x);
        e.faceX = p.x >= e.x ? 1 : -1;
        if (d > 38 * (e.scale || 1)) {
          e.x += Math.cos(a) * sp * 0.72 * dt;
          e.y += Math.sin(a) * sp * 0.72 * dt;
          e.moving = true;
        }
        e.atkCd -= dt;
        if (d <= 48 * (e.scale || 1) && e.atkCd <= 0) {
          e.atkCd = e.isBoss ? 1.15 : 1.35;
          let dmg = Math.max(2, e.atk - Math.floor(p.def * 0.5));
          if (p.shield > 0) {
            const ab = Math.min(p.shield, dmg);
            p.shield -= ab; dmg -= ab;
          }
          p.hp -= dmg;
          floater(p.x, p.y - 36, '-' + dmg, '#ff5e5e');
          if (p.hp <= 0) {
            p.hp = Math.round(p.maxHp * 0.65);
            toast('Bạn đã gục ngã! Hồi sinh tại Doanh Trại Thợ Săn.', 'bad');
            enterZone('camp', 700, 640);
          }
        }
      } else {
        e.wanderT -= dt;
        if (e.wanderT <= 0) {
          e.wanderT = 1.6 + Math.random() * 2;
          e.wx = (Math.random() - 0.5) * 2; e.wy = (Math.random() - 0.5) * 2;
        }
        e.x = Math.max(60, Math.min(zone.width - 60, e.x + e.wx * sp * 0.28 * dt));
        e.y = Math.max(60, Math.min(zone.height - 60, e.y + e.wy * sp * 0.28 * dt));
        e.faceX = e.wx >= 0 ? 1 : -1;
        e.moving = Math.hypot(e.wx, e.wy) > 0.2;
      }
    });

    // Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      let hit = false;
      for (const e of state.entities) {
        if (!e.dead && Math.hypot(e.x - pr.x, e.y - pr.y) < 28 * (e.scale || 1)) {
          damageEntity(e, pr.dmg, { elem: pr.elem, torpor: pr.torpor, emp: pr.emp, crit: pr.crit, color: pr.color });
          if (pr.harpoon) { e.x += (p.x - e.x) * 0.28; e.y += (p.y - e.y) * 0.28; }
          hit = true; break;
        }
      }
      if (hit || pr.life <= 0) state.projectiles.splice(i, 1);
    }

    // FX & Floaters
    for (let i = state.fx.length - 1; i >= 0; i--) { state.fx[i].life -= dt; if (state.fx[i].life <= 0) state.fx.splice(i, 1); }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i]; f.y += f.vy * dt; f.life -= dt; if (f.life <= 0) state.floaters.splice(i, 1);
    }

    // Auto Portal collision (when walking directly onto portal center)
    (zone.portals || []).forEach(pt => {
      if (Math.hypot(pt.x - p.x, pt.y - p.y) < 32 && !state.portalCooldown) {
        state.portalCooldown = 1.2;
        enterZone(pt.target, pt.tx, pt.ty);
      }
    });
    if (state.portalCooldown > 0) state.portalCooldown = Math.max(0, state.portalCooldown - dt);

    window.KNG.MP.tick(dt, state);
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function loop(ts) {
    if (!running) return;
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    // 30FPS Battery Saver throttle
    if (state.settings.fps30) {
      frameAccum += rawDt;
      if (frameAccum < 1 / 31) return;
      step(frameAccum);
      frameAccum = 0;
    } else {
      step(rawDt);
    }

    window.KNG.Render.render(ctx, state, canvas.width, canvas.height);
    window.KNG.Render.renderMinimap(miniCanvas, state);
    updateHUD();

    fpsCount++; fpsTimer += rawDt;
    if (fpsTimer >= 0.8) { curFps = Math.round(fpsCount / fpsTimer); fpsCount = 0; fpsTimer = 0; }
  }

  // ========= MODALS =========
  function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    currentModal = null;
  }

  function openModal(type, extra) {
    currentModal = type;
    const ov = document.getElementById('modal-overlay');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-content');
    ov.classList.remove('hidden');

    if (type === 'stats') {
      const p = state.player;
      title.textContent = `📊 Chỉ Số Nhân Vật — ${p.name} [Lv.${p.lv}]`;
      const statDefs = [
        ['hp', 'Sinh Lực (HP)', '+25 HP tối đa'],
        ['atk', 'Tấn Công (ATK)', '+5 sát thương'],
        ['def', 'Phòng Thủ (DEF)', '+3 giáp'],
        ['spd', 'Tốc Độ (SPD)', '+8 tốc chạy'],
        ['sta', 'Thể Lực (STA)', '+12 STA tối đa']
      ];
      body.innerHTML = `<p>Điểm chỉ số chưa cộng: <strong style="color:var(--gold)">${p.statPts}</strong> | Cảnh giới: <strong>${window.KNG.getRealmName(p.lv)}</strong> | Vàng: <strong style="color:var(--gold)">${p.gold}G</strong></p>` +
        statDefs.map(([k, lbl, desc]) =>
          `<div class="stat-row"><span><strong>${lbl}</strong> (${p.stats[k]}) — <small>${desc}</small></span><button class="pixel-btn gold" data-addstat="${k}" ${p.statPts <= 0 ? 'disabled' : ''}>+1</button></div>`
        ).join('') +
        `<div style="margin-top:10px"><button class="pixel-btn cyan" id="btn-go-heroes">🔄 Chọn / Đổi Tướng (tại Doanh Trại)</button></div>`;
      body.querySelectorAll('[data-addstat]').forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.addstat;
          if (p.statPts > 0) { p.statPts--; p.stats[k]++; recalcStats(); openModal('stats'); saveGame(true); }
        };
      });
      body.querySelector('#btn-go-heroes').onclick = () => openModal('heroes');
    } else if (type === 'heroes') {
      title.textContent = '⚔️ 4 Tướng Huyền Thoại';
      const atCamp = state.zoneId === 'camp';
      body.innerHTML = `<p>${atCamp ? 'Chọn tướng để hóa thân:' : '⚠️ Bạn chỉ có thể đổi tướng tại Doanh Trại Thợ Săn!'}</p><div class="grid-cards">` +
        window.KNG.HEROES.map(h =>
          `<div class="card ${state.player.heroId === h.id ? 'active' : ''}">
            <div class="card-title">${h.icon} ${h.name}</div>
            <div class="card-sub">${h.title}</div>
            <div style="font-size:10px"><b>Q:</b> ${h.skillName}<br>${h.skillDesc}</div>
            <button class="pixel-btn gold" data-pickhero="${h.id}" ${!atCamp && state.player.heroId !== h.id ? 'disabled' : ''}>${state.player.heroId === h.id ? 'Đang dùng' : 'Chọn'}</button>
          </div>`
        ).join('') + `</div>`;
      body.querySelectorAll('[data-pickhero]').forEach(b => {
        b.onclick = () => {
          state.player.heroId = b.dataset.pickhero;
          const h = window.KNG.HEROES.find(x => x.id === state.player.heroId);
          if (h && !state.ownedWeapons.includes(h.starterWeapon)) state.ownedWeapons.push(h.starterWeapon);
          recalcStats(); updateHUD(); openModal('heroes'); toast(`Đã đổi sang ${h.name}!`, 'good');
        };
      });
    } else if (type === 'bag') {
      title.textContent = `🎒 Túi Đồ — Vàng: ${state.player.gold}G`;
      const wpns = state.ownedWeapons.map(id => window.KNG.WEAPONS.find(w => w.id === id)).filter(Boolean);
      const arms = state.ownedArmors.map(id => window.KNG.ARMORS.find(a => a.id === id)).filter(Boolean);
      body.innerHTML = `<h4>Vũ Khí Đã Có</h4><div class="grid-cards">` +
        wpns.map(w => `<div class="card ${state.player.weaponId === w.id ? 'equipped' : ''}">
          <div class="card-title">${w.icon} ${w.name}</div><div class="card-sub">${w.era} | DMG ${w.dmg}</div>
          <button class="pixel-btn" data-eqw="${w.id}">${state.player.weaponId === w.id ? 'Đang trang bị' : 'Trang bị'}</button>
        </div>`).join('') + `</div>` +
        `<h4 style="margin-top:10px">Giáp Đã Có</h4><div class="grid-cards">` +
        (arms.length ? arms.map(a => `<div class="card ${state.player.armorId === a.id ? 'equipped' : ''}">
          <div class="card-title">${a.icon} ${a.name}</div><div class="card-sub">DEF +${a.def} | HP +${a.hp}</div>
          <button class="pixel-btn" data-eqa="${a.id}">${state.player.armorId === a.id ? 'Đang mặc' : 'Mặc giáp'}</button>
        </div>`).join('') : '<small>Chưa chế tạo giáp. Mở Bàn Chế Tạo (K)!</small>') + `</div>` +
        `<h4 style="margin-top:10px">Vật Phẩm & Ấn Ký Cổ Đại</h4><div class="grid-cards">` +
        Object.entries(state.inv).filter(([, q]) => q > 0).map(([id, q]) => {
          const it = window.KNG.ITEMS[id] || { name: id, icon: '📦' };
          return `<div class="card"><div class="card-title">${it.icon} ${it.name}</div><div class="card-sub">Số lượng: <b>${q}</b></div>
            ${it.type === 'food' ? `<button class="pixel-btn green" data-eat="${id}">Ăn (+${it.heal} HP)</button>` : ''}</div>`;
        }).join('') + `</div>`;
      body.querySelectorAll('[data-eqw]').forEach(b => b.onclick = () => { state.player.weaponId = b.dataset.eqw; openModal('bag'); });
      body.querySelectorAll('[data-eqa]').forEach(b => b.onclick = () => { state.player.armorId = b.dataset.eqa; recalcStats(); openModal('bag'); });
      body.querySelectorAll('[data-eat]').forEach(b => b.onclick = () => {
        const id = b.dataset.eat; const it = window.KNG.ITEMS[id];
        if ((state.inv[id] || 0) > 0) { state.inv[id]--; state.player.hp = Math.min(state.player.maxHp, state.player.hp + it.heal); openModal('bag'); }
      });
    } else if (type === 'craft') {
      title.textContent = '⚒ Bàn Chế Tạo & Lắp Ráp Cơ Khí';
      body.innerHTML = `<div class="grid-cards">` +
        window.KNG.RECIPES.map((r, i) => {
          let label = '', sub = '';
          if (r.out) { const it = window.KNG.ITEMS[r.out]; label = `${it.icon} ${it.name} x${r.qty}`; sub = r.cat; }
          else if (r.outWeapon) { const w = window.KNG.WEAPONS.find(x => x.id === r.outWeapon); label = `${w.icon} ${w.name}`; sub = w.era + ' • DMG ' + w.dmg; }
          else if (r.outArmor) { const a = window.KNG.ARMORS.find(x => x.id === r.outArmor); label = `${a.icon} ${a.name}`; sub = `DEF+${a.def} HP+${a.hp}`; }
          else if (r.outPet) { const c = window.KNG.CREATURE_MAP[r.outPet]; label = `🤖 Lắp ${c.name}`; sub = `Yêu cầu Lv.${c.tameLv}`; }
          const costStr = Object.entries(r.cost).map(([k, v]) => `${window.KNG.ITEMS[k].icon}${v}(${state.inv[k] || 0})`).join(' ');
          const can = Object.entries(r.cost).every(([k, v]) => (state.inv[k] || 0) >= v);
          return `<div class="card"><div class="card-title">${label}</div><div class="card-sub">${sub}</div><div style="font-size:10px">${costStr}</div>
            <button class="pixel-btn ${can ? 'gold' : ''}" data-craft="${i}" ${can ? '' : 'disabled'}>Chế tạo</button></div>`;
        }).join('') + `</div>`;
      body.querySelectorAll('[data-craft]').forEach(b => b.onclick = () => {
        const r = window.KNG.RECIPES[Number(b.dataset.craft)];
        if (!Object.entries(r.cost).every(([k, v]) => (state.inv[k] || 0) >= v)) return;
        if (r.outPet) {
          const sp = window.KNG.CREATURE_MAP[r.outPet];
          const chk = window.KNG.Taming.canTame(state.player.lv, sp);
          if (!chk.ok) { toast(chk.reason, 'bad'); return; }
          Object.entries(r.cost).forEach(([k, v]) => state.inv[k] -= v);
          addTamedPet(sp, Math.max(1, state.player.lv - 2), null, 'Lắp ráp');
        } else {
          Object.entries(r.cost).forEach(([k, v]) => state.inv[k] -= v);
          if (r.out) addItem(r.out, r.qty);
          if (r.outWeapon && !state.ownedWeapons.includes(r.outWeapon)) state.ownedWeapons.push(r.outWeapon);
          if (r.outArmor && !state.ownedArmors.includes(r.outArmor)) state.ownedArmors.push(r.outArmor);
          toast('Chế tạo thành công!', 'good');
        }
        progressQuest('craft', 1);
        saveGame(true);
        openModal('craft');
      });
    } else if (type === 'pets') {
      title.textContent = `🐾 Thú Thuần Hóa (${state.pets.length})`;
      if (state.pets.length === 0) {
        body.innerHTML = `<p>Chưa có thú nuôi! Dùng 4 cách thuần hóa:</p><ul><li>🍼 Bắt con non bằng Viên Nang Thu Thú (E)</li><li>💉 Bắn Súng Gây Mê → Ngủ → Cho ăn (E)</li><li>🥚 Trộm trứng → Ấp tại Lò Ấp Trứng Doanh Trại</li><li>⚡ Bắn Súng EMP vào Thú Cơ Khí → Hack (E) hoặc Lắp Ráp ở Bàn Chế Tạo</li></ul>`;
        return;
      }
      body.innerHTML = `<div class="grid-cards">` + state.pets.map(pet => {
        const isAct = state.activePet && state.activePet.uid === pet.uid;
        return `<div class="card ${isAct ? 'active' : ''}">
          <div class="card-title">[Lv.${pet.lv}] ${pet.name}</div>
          <div class="card-sub"><span class="badge ${pet.habitat}">${pet.habitat.toUpperCase()}</span> ${pet.saddle ? '✅ Có Yên' : 'Chưa Yên'} • Điểm dư: <b>${pet.statPts}</b></div>
          <div style="font-size:10px">HP ${pet.hp}/${pet.maxHp} • ATK ${pet.atk} • SPD ${pet.spd}</div>
          <div class="form-row">
            <button class="pixel-btn ${isAct ? 'green' : ''}" data-actpet="${pet.uid}">${isAct ? 'Đang gọi' : 'Xuất chiến'}</button>
            ${!pet.saddle ? `<button class="pixel-btn gold" data-sadpet="${pet.uid}">Gắn Yên</button>` : ''}
          </div>
          ${pet.statPts > 0 ? `<div class="form-row">
            <button class="pixel-btn" data-pstat="${pet.uid}:hp">+HP</button>
            <button class="pixel-btn" data-pstat="${pet.uid}:atk">+ATK</button>
            <button class="pixel-btn" data-pstat="${pet.uid}:spd">+SPD</button>
          </div>` : ''}
        </div>`;
      }).join('') + `</div>`;
      body.querySelectorAll('[data-actpet]').forEach(b => b.onclick = () => {
        state.activePet = state.pets.find(x => x.uid === b.dataset.actpet);
        state.mounted = false; state.flying = false; openModal('pets');
      });
      body.querySelectorAll('[data-sadpet]').forEach(b => b.onclick = () => {
        const pet = state.pets.find(x => x.uid === b.dataset.sadpet);
        const r = window.KNG.Taming.equipSaddle(pet, state);
        toast(r.msg, r.ok ? 'good' : 'bad'); openModal('pets');
      });
      body.querySelectorAll('[data-pstat]').forEach(b => b.onclick = () => {
        const [uid, st] = b.dataset.pstat.split(':');
        const pet = state.pets.find(x => x.uid === uid);
        window.KNG.Taming.allocatePetStat(pet, st); openModal('pets');
      });
    } else if (type === 'incubator') {
      title.textContent = '🥚 Lò Ấp Trứng Cổ Đại';
      const now = Date.now();
      if (!state.incubating.length) {
        body.innerHTML = '<p>Chưa có trứng đang ấp. Hãy đi trộm trứng hoang dã ở các khu vực (Stegosaurus, Ankylosaurus, Spinosaurus, T-Rex, Mosasaurus, Quetzal)!</p>';
        return;
      }
      body.innerHTML = state.incubating.map((eg, i) => {
        const sp = window.KNG.CREATURE_MAP[eg.creatureId];
        const left = Math.max(0, Math.ceil((eg.endsAt - now) / 1000));
        return `<div class="stat-row"><span>🥚 <b>${sp.name}</b> — ${left > 0 ? `Còn ${left}s` : 'ĐÃ CHÍN!'}</span>
          <button class="pixel-btn gold" data-hatch="${i}" ${left > 0 ? 'disabled' : ''}>Ấp nở</button></div>`;
      }).join('');
      body.querySelectorAll('[data-hatch]').forEach(b => b.onclick = () => {
        const idx = Number(b.dataset.hatch);
        const eg = state.incubating[idx];
        const sp = window.KNG.CREATURE_MAP[eg.creatureId];
        state.incubating.splice(idx, 1);
        addTamedPet(sp, Math.max(1, Math.min(sp.lvMax, state.player.lv)), null, 'Ấp Trứng');
        openModal('incubator');
      });
    } else if (type === 'bestiary') {
      title.textContent = `📖 Sổ Tay Sinh Vật (${window.KNG.CREATURES.length} loài)`;
      body.innerHTML = `<div class="grid-cards">` + window.KNG.CREATURES.map(c => {
        const b = state.bestiary[c.id] || { seen: 0, killed: 0, tamed: 0, elements: [] };
        return `<div class="card ${b.seen ? '' : 'locked'}">
          <div class="card-title">${c.icon} ${c.name}</div>
          <div class="card-sub"><span class="badge ${c.habitat}">${c.habitat.toUpperCase()}</span> ${c.mecha ? '<span class="badge mecha">MECHA</span>' : ''} • Thuần: Lv.${c.tameLv} (${c.method})</div>
          <div style="font-size:10px">Gặp: ${b.seen} | Hạ: ${b.killed} | Thuần: ${b.tamed}<br>Nguyên tố: ${b.elements.length ? b.elements.map(e => window.KNG.ELEMENTS[e].icon).join(' ') : 'Chưa'}</div>
        </div>`;
      }).join('') + `</div>`;
    } else if (type === 'quests') {
      const today = new Date().toISOString().slice(0, 10);
      const canClaimAtt = state.attendance.lastClaim !== today;
      title.textContent = '📅 Điểm Danh 7 Ngày & Nhiệm Vụ Hằng Ngày';
      body.innerHTML = `<h4>Điểm Danh 7 Ngày (Hiện tại: Ngày ${state.attendance.day}/7)</h4><div class="grid-cards">` +
        window.KNG.ATTENDANCE_REWARDS.map(r => {
          const claimed = r.day <= state.attendance.day;
          const isNext = r.day === (state.attendance.day % 7) + 1 && canClaimAtt;
          return `<div class="card ${claimed ? 'active' : ''}">
            <div class="card-title">${r.label}</div>
            <div class="card-sub">+${r.gold}G ${r.exp ? '+ ' + r.exp + ' EXP' : ''}</div>
            ${isNext ? `<button class="pixel-btn gold" id="btn-claim-att">Nhận quà</button>` : `<span class="badge">${claimed ? 'Đã nhận' : 'Khóa'}</span>`}
          </div>`;
        }).join('') + `</div><h4 style="margin-top:12px">3 Nhiệm Vụ Hằng Ngày</h4>` +
        state.dailyQuests.list.map(q =>
          `<div class="stat-row"><span><b>${q.title}</b> (${q.prog}/${q.goal}) — +${q.rewardGold}G +${q.rewardExp}EXP</span>
            <button class="pixel-btn ${q.prog >= q.goal && !q.claimed ? 'gold' : ''}" data-claimq="${q.id}" ${q.prog >= q.goal && !q.claimed ? '' : 'disabled'}>${q.claimed ? 'Đã nhận' : 'Nhận'}</button></div>`
        ).join('');
      const attBtn = body.querySelector('#btn-claim-att');
      if (attBtn) attBtn.onclick = () => {
        const nextDay = (state.attendance.day % 7) + 1;
        const rw = window.KNG.ATTENDANCE_REWARDS[nextDay - 1];
        state.attendance.day = nextDay; state.attendance.lastClaim = today;
        state.player.gold += rw.gold;
        if (rw.exp) grantExp(rw.exp);
        Object.entries(rw.items || {}).forEach(([k, v]) => addItem(k, v));
        toast(`🎁 Đã nhận quà Điểm Danh ${rw.label}!`, 'good');
        saveGame(true); openModal('quests');
      };
      body.querySelectorAll('[data-claimq]').forEach(b => b.onclick = () => {
        const q = state.dailyQuests.list.find(x => x.id === b.dataset.claimq);
        if (q && q.prog >= q.goal && !q.claimed) {
          q.claimed = true; state.player.gold += q.rewardGold; grantExp(q.rewardExp);
          toast(`Đã nhận thưởng: ${q.title}!`, 'good'); saveGame(true); openModal('quests');
        }
      });
    } else if (type === 'giftcode') {
      title.textContent = '🎁 Nhập Giftcode (12 Mã Quà)';
      body.innerHTML = `<div class="form-row"><input id="gc-input" placeholder="Nhập mã quà (VD: HOANGDA2026)"><button class="pixel-btn gold" id="gc-btn">Đổi quà</button></div>
        <p class="card-sub">Đã dùng: ${state.redeemedCodes.length}/12 mã. Gợi ý: <code>HOANGDA2026</code>, <code>KYUCTHEP</code>, <code>PIXELHD</code>, <code>THOSUONG</code>, <code>MECHAHERO</code>, <code>PHANTRIDUNG</code>...</p>`;
      body.querySelector('#gc-btn').onclick = () => {
        const code = body.querySelector('#gc-input').value.trim().toUpperCase();
        const gc = window.KNG.GIFTCODES[code];
        if (!gc) { toast('Mã Giftcode không hợp lệ!', 'bad'); return; }
        if (state.redeemedCodes.includes(code)) { toast('Bạn đã dùng mã này rồi!', 'bad'); return; }
        state.redeemedCodes.push(code);
        if (gc.gold) state.player.gold += gc.gold;
        if (gc.exp) grantExp(gc.exp);
        Object.entries(gc.items || {}).forEach(([k, v]) => addItem(k, v));
        toast(`🎁 Nhận ${gc.label} thành công!`, 'good');
        saveGame(true); openModal('giftcode');
      };
    } else if (type === 'rank') {
      const ev = window.KNG.MP.getActiveEvent();
      title.textContent = '🏆 Bảng Xếp Hạng & Sự Kiện';
      const rows = [
        { name: state.player.name + ' (Bạn)', lv: state.player.lv, score: state.player.score },
        ...Object.values(state.peers).map(pr => ({ name: pr.name, lv: pr.lv, score: pr.lv * 180 })),
        { name: 'Thần Thú Săn Mồi', lv: 88, score: 18500 },
        { name: 'Lôi Kiếm Sư', lv: 74, score: 14200 },
        { name: 'Kỹ Sư Omega', lv: 62, score: 10900 }
      ].sort((a, b) => b.score - a.score);
      body.innerHTML = `<div class="card active" style="margin-bottom:10px"><div class="card-title">⚡ Sự kiện đang diễn ra: ${ev.name}</div><div class="card-sub">${ev.desc}</div></div>
        <table class="rpg-table"><thead><tr><th>#</th><th>Thợ Săn</th><th>Cấp</th><th>Điểm</th></tr></thead><tbody>` +
        rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.name}</td><td>Lv.${r.lv}</td><td>${r.score}</td></tr>`).join('') + `</tbody></table>`;
    } else if (type === 'multi') {
      title.textContent = '🌐 Chơi Nhiều Người P2P (PeerJS)';
      const mp = window.KNG.MP;
      body.innerHTML = `<p>Trạng thái: <b>${mp.status.toUpperCase()}</b> ${mp.roomCode ? `| Mã phòng: <b style="color:var(--gold)">${mp.roomCode}</b>` : ''} | Số đồng đội: ${Object.keys(mp.conns).length}</p>
        <div class="form-row"><button class="pixel-btn gold" id="mp-create">➕ Tạo Phòng Mới</button>
        <input id="mp-code" placeholder="Mã phòng (6 ký tự)" maxlength="6"><button class="pixel-btn cyan" id="mp-join">Vào Phòng</button>
        <button class="pixel-btn danger" id="mp-disc">Ngắt kết nối</button></div>
        <p class="card-sub">Chế độ Chơi Đơn vẫn hoạt động 100% khi không có mạng.</p>`;
      body.querySelector('#mp-create').onclick = () => { mp.createRoom(state, logChat, toast); setTimeout(() => openModal('multi'), 500); };
      body.querySelector('#mp-join').onclick = () => { mp.joinRoom(body.querySelector('#mp-code').value, state, logChat, toast); setTimeout(() => openModal('multi'), 800); };
      body.querySelector('#mp-disc').onclick = () => { mp.disconnect(state); openModal('multi'); };
    } else if (type === 'seal_gate') {
      const gate = extra;
      title.textContent = '🚪 ' + gate.name;
      const hasMain = gate.seals.every(s => (state.inv[s] || 0) > 0);
      const hasUlt = gate.ultimateSeals && gate.ultimateSeals.every(s => (state.inv[s] || 0) > 0);
      body.innerHTML = `<p>Đặt Ấn Ký Cổ Đại để triệu hồi Siêu Boss:</p>
        <p>Yêu cầu: ${gate.seals.map(s => `${window.KNG.ITEMS[s].icon} ${window.KNG.ITEMS[s].name} (${state.inv[s] || 0})`).join(' • ')}</p>
        <div class="form-row"><button class="pixel-btn gold" id="sg-summon" ${hasMain ? '' : 'disabled'}>🔥 Triệu Hồi ${window.KNG.BOSSES[gate.bossId].name}</button>
        ${gate.ultimateBossId ? `<button class="pixel-btn danger" id="sg-ult" ${hasUlt ? '' : 'disabled'}>⚡ Hợp Nhất 6 Ấn: ${window.KNG.BOSSES[gate.ultimateBossId].name}</button>` : ''}</div>`;
      body.querySelector('#sg-summon').onclick = () => {
        gate.seals.forEach(s => state.inv[s]--);
        closeModal(); summonBoss(gate.bossId);
      };
      const u = body.querySelector('#sg-ult');
      if (u) u.onclick = () => {
        gate.ultimateSeals.forEach(s => state.inv[s]--);
        closeModal(); summonBoss(gate.ultimateBossId);
      };
    } else if (type === 'settings') {
      title.textContent = '⚙ Cài Đặt, Tiết Kiệm Pin & Lưu Trữ';
      body.innerHTML = `<div class="stat-row"><span>Chất lượng đồ họa</span><button class="pixel-btn" id="set-q">${state.settings.quality === 'high' ? 'HD Đầy Đủ' : 'Nhẹ (Low FX)'}</button></div>
        <div class="stat-row"><span>Tiết kiệm pin 30FPS</span><button class="pixel-btn ${state.settings.fps30 ? 'active' : ''}" id="set-fps">${state.settings.fps30 ? 'BẬT (30FPS)' : 'TẮT (60FPS)'}</button></div>
        <div class="form-row" style="margin-top:10px">
          <button class="pixel-btn green" id="set-save">💾 Lưu Ngay</button>
          <button class="pixel-btn cyan" id="set-exp">📤 Xuất .json</button>
          <label class="pixel-btn">📥 Nhập .json <input id="set-imp" type="file" accept=".json" style="display:none"></label>
        </div>
        <p class="card-sub">Phiên bản Save: <b>SAVE_VERSION = ${SAVE_VERSION}</b> (tự chống lỗi phiên bản).</p>`;
      body.querySelector('#set-q').onclick = () => { state.settings.quality = state.settings.quality === 'high' ? 'low' : 'high'; saveGame(true); openModal('settings'); };
      body.querySelector('#set-fps').onclick = () => { state.settings.fps30 = !state.settings.fps30; saveGame(true); openModal('settings'); };
      body.querySelector('#set-save').onclick = () => saveGame(false);
      body.querySelector('#set-exp').onclick = () => {
        saveGame(true);
        const blob = new Blob([localStorage.getItem(SAVE_KEY) || '{}'], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'ky-nguyen-hoang-da-save.json'; a.click();
      };
      body.querySelector('#set-imp').onchange = (e) => {
        const file = e.target.files[0]; if (!file) return;
        const rd = new FileReader();
        rd.onload = () => {
          try {
            const obj = JSON.parse(rd.result);
            localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
            toast('Đã nhập file Save! Tải lại trang...', 'good');
            setTimeout(() => location.reload(), 600);
          } catch (err) { toast('File .json không hợp lệ!', 'bad'); }
        };
        rd.readAsText(file);
      };
    } else if (type === 'admin') {
      title.textContent = '🔐 Bảng Quyền Admin (F9)';
      if (!adminUnlocked) {
        body.innerHTML = `<div class="form-row"><input id="adm-pw" type="password" placeholder="Nhập mật khẩu Admin"><button class="pixel-btn gold" id="adm-login">Mở khóa</button></div>`;
        body.querySelector('#adm-login').onclick = () => {
          if (body.querySelector('#adm-pw').value === 'admin123') { adminUnlocked = true; openModal('admin'); }
          else toast('Sai mật khẩu!', 'bad');
        };
      } else {
        body.innerHTML = `<div class="form-row">
          <button class="pixel-btn gold" id="adm-lv">+20 Level</button>
          <button class="pixel-btn green" id="adm-gold">+5000 Vàng</button>
          <button class="pixel-btn cyan" id="adm-seals">+Đủ 6 Ấn Ký</button>
          <button class="pixel-btn" id="adm-mats">+Đủ Nguyên Liệu</button>
          <button class="pixel-btn" id="adm-allwpn">Mở Full Vũ Khí</button>
          <button class="pixel-btn danger" id="adm-boss">Triệu Hồi Omega Titan</button>
        </div>
        <div class="form-row"><span>Dịch chuyển:</span>
          ${Object.values(window.KNG.ZONES).map(z => `<button class="pixel-btn" data-tp="${z.id}">${z.name}</button>`).join('')}
        </div>`;
        body.querySelector('#adm-lv').onclick = () => { state.player.lv += 20; state.player.statPts += 60; recalcStats(); toast('+20 Level!', 'good'); };
        body.querySelector('#adm-gold').onclick = () => { state.player.gold += 5000; toast('+5000G!', 'good'); };
        body.querySelector('#adm-seals').onclick = () => { window.KNG.ANCIENT_SEALS.forEach(s => addItem(s.id, 1)); toast('Đã cấp đủ 6 Ấn Ký Cổ Đại!', 'good'); };
        body.querySelector('#adm-mats').onclick = () => { ['wood','stone','hide','bone','feather','crystal','alloy','tech_scrap','energy_core','capsule','ammo','tranq_dart','emp_cell','plasma_cell','acid_flask','saddle_land','saddle_water','saddle_air','meat'].forEach(k => addItem(k, 20)); toast('Đã cấp nguyên liệu!', 'good'); };
        body.querySelector('#adm-allwpn').onclick = () => { state.ownedWeapons = window.KNG.WEAPONS.map(w => w.id); toast('Đã mở toàn bộ vũ khí!', 'good'); };
        body.querySelector('#adm-boss').onclick = () => { closeModal(); summonBoss('boss_omega_titan'); };
        body.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { closeModal(); enterZone(b.dataset.tp); });
      }
    }
  }

  function renderBuildBar() {
    const wrap = document.getElementById('build-items');
    wrap.innerHTML = window.KNG.BUILDABLES.map(b =>
      `<div class="build-slot ${selectedBuildType === b.id ? 'active' : ''}" data-bs="${b.id}">
        <div style="font-size:16px">${b.icon}</div><div>${b.name}</div>
      </div>`
    ).join('');
    wrap.querySelectorAll('[data-bs]').forEach(el => {
      el.onclick = () => { selectedBuildType = el.dataset.bs; renderBuildBar(); };
    });
  }

  function toggleBuildMode() {
    state.buildMode = !state.buildMode;
    document.getElementById('build-bar').classList.toggle('hidden', !state.buildMode);
    document.getElementById('btn-build-toggle').classList.toggle('active', state.buildMode);
    renderBuildBar();
  }

  function placeBuildAt(wx, wy) {
    const def = window.KNG.BUILDABLES.find(x => x.id === selectedBuildType);
    if (!def) return;
    if (!Object.entries(def.cost).every(([k, v]) => (state.inv[k] || 0) >= v)) {
      toast('Không đủ nguyên liệu để xây ' + def.name, 'bad'); return;
    }
    Object.entries(def.cost).forEach(([k, v]) => state.inv[k] -= v);
    const gx = Math.round(wx / 40) * 40, gy = Math.round(wy / 40) * 40;
    if (!state.builds[state.zoneId]) state.builds[state.zoneId] = [];
    state.builds[state.zoneId].push({ type: def.id, x: gx, y: gy });
    saveGame(true);
  }

  // ========= INPUT BINDINGS =========
  function bindInputs() {
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      keys[e.code] = true;
      if (e.code === 'KeyQ') performSkillQ();
      else if (e.code === 'Space') { e.preventDefault(); performDash(); }
      else if (e.code === 'KeyE') interactE();
      else if (e.code === 'KeyJ') openModal('quests');
      else if (e.code === 'KeyZ') performAttack();
      else if (e.code === 'KeyR') toggleMount();
      else if (e.code === 'KeyF') toggleFly();
      else if (e.code === 'KeyB') toggleBuildMode();
      else if (e.code === 'KeyU') { state.autoHunt = !state.autoHunt; updateHUD(); }
      else if (e.code === 'Tab') { e.preventDefault(); switchWeapon(); }
      else if (e.code === 'KeyC') openModal('stats');
      else if (e.code === 'KeyI') openModal('bag');
      else if (e.code === 'KeyK') openModal('craft');
      else if (e.code === 'KeyM') openModal('bestiary');
      else if (e.code === 'KeyP') openModal('pets');
      else if (e.code === 'F9') { e.preventDefault(); openModal('admin'); }
      else if (e.code === 'Escape') closeModal();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left - canvas.width / 2 + state.camX;
      const wy = e.clientY - rect.top - canvas.height / 2 + state.camY;
      state.mouseWorld = { x: wx, y: wy };
      state.player.aimAngle = Math.atan2(wy - state.player.y, wx - state.player.x);
      state.player.faceX = wx >= state.player.x ? 1 : -1;
    });
    canvas.addEventListener('mousedown', e => {
      if (currentModal) return;
      const rect = canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left - canvas.width / 2 + state.camX;
      const wy = e.clientY - rect.top - canvas.height / 2 + state.camY;
      if (state.buildMode) {
        if (e.button === 2) {
          const arr = state.builds[state.zoneId] || [];
          const idx = arr.findIndex(b => Math.hypot(b.x - wx, b.y - wy) < 30);
          if (idx >= 0) { arr.splice(idx, 1); saveGame(true); }
        } else placeBuildAt(wx, wy);
      } else {
        attackHold = true; performAttack();
      }
    });
    window.addEventListener('mouseup', () => { attackHold = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    // HUD buttons
    document.querySelectorAll('[data-modal]').forEach(btn => {
      btn.onclick = () => openModal(btn.dataset.modal);
    });
    document.getElementById('btn-open-hero').onclick = () => openModal('stats');
    document.getElementById('btn-build-toggle').onclick = toggleBuildMode;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('btn-attack').onmousedown = () => { attackHold = true; performAttack(); };
    document.getElementById('btn-attack').ontouchstart = e => { e.preventDefault(); attackHold = true; performAttack(); };
    window.addEventListener('touchend', () => { attackHold = false; });
    document.getElementById('btn-skill-q').onclick = performSkillQ;
    document.getElementById('btn-dash').onclick = performDash;
    document.getElementById('btn-weapon').onclick = switchWeapon;
    document.getElementById('equipped-pill').onclick = switchWeapon;
    document.getElementById('btn-interact').onclick = interactE;
    document.getElementById('btn-autohunt').onclick = () => { state.autoHunt = !state.autoHunt; updateHUD(); };
    document.getElementById('btn-mount').onclick = toggleMount;
    document.getElementById('btn-fly').onclick = toggleFly;

    document.getElementById('btn-toggle-tracker').onclick = () => {
      const b = document.getElementById('tracker-body');
      b.classList.toggle('hidden');
      document.getElementById('tracker-arrow').textContent = b.classList.contains('hidden') ? '▸' : '▾';
    };
    document.getElementById('btn-toggle-chat').onclick = () => {
      document.getElementById('chat-panel').classList.toggle('collapsed');
    };
    document.getElementById('btn-chat-send').onclick = () => {
      const inp = document.getElementById('chat-input');
      const txt = inp.value.trim(); if (!txt) return;
      logChat(`${state.player.name}: ${txt}`, '');
      window.KNG.MP.sendChat(state.player.name, txt);
      inp.value = '';
    };

    // Virtual Joystick (Touch + Mouse)
    const jz = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    const jMove = (cx, cy) => {
      const r = jz.getBoundingClientRect();
      const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
      let dx = cx - ox, dy = cy - oy;
      const dist = Math.hypot(dx, dy), max = 34;
      if (dist > max) { dx = dx / dist * max; dy = dy / dist * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      joy.dx = dx / max; joy.dy = dy / max;
    };
    jz.addEventListener('touchstart', e => { e.preventDefault(); joy.active = true; jMove(e.touches[0].clientX, e.touches[0].clientY); });
    jz.addEventListener('touchmove', e => { e.preventDefault(); if (joy.active) jMove(e.touches[0].clientX, e.touches[0].clientY); });
    jz.addEventListener('touchend', () => { joy.active = false; joy.dx = 0; joy.dy = 0; knob.style.transform = 'translate(0,0)'; });
  }

  function startGame(openMulti) {
    const nameInp = document.getElementById('title-player-name').value.trim();
    if (nameInp) state.player.name = nameInp;
    document.getElementById('title-screen').classList.add('hidden');
    recalcStats();
    updateTrackerUI();
    enterZone(state.zoneId || 'camp', state.player.x, state.player.y);
    running = true;
    lastTs = 0;
    requestAnimationFrame(loop);
    logChat('[Hệ thống] Chào mừng đến với Kỷ Nguyên Hoang Dã: Ký Ức Thép!', 'sys');
    if (openMulti) setTimeout(() => openModal('multi'), 350);
    setInterval(() => saveGame(true), 25000);
  }

  function init() {
    window.KNG.Render.loadAssets();
    const saved = loadSave();
    ensureDailyQuests(saved);
    state = Object.assign(saved, {
      time: 0, camX: saved.player.x, camY: saved.player.y,
      props: [], entities: [], eggs: [], chests: [], projectiles: [], fx: [], floaters: [],
      peers: {}, activeBoss: null,
      activePet: saved.pets.find(x => x.uid === saved.activePetUid) || saved.pets[0] || null,
      mounted: false, flying: false, autoHunt: false, buildMode: false, portalCooldown: 0
    });

    resize();
    bindInputs();

    // Populate title hero selector
    const strip = document.getElementById('title-hero-strip');
    const drawStrip = () => {
      strip.innerHTML = window.KNG.HEROES.map(h =>
        `<div class="title-hero-opt ${state.player.heroId === h.id ? 'active' : ''}" data-th="${h.id}">
          <div style="font-size:18px">${h.icon}</div><strong>${h.name}</strong><span>${h.title}</span>
        </div>`
      ).join('');
      strip.querySelectorAll('[data-th]').forEach(el => {
        el.onclick = () => {
          state.player.heroId = el.dataset.th;
          const h = window.KNG.HEROES.find(x => x.id === state.player.heroId);
          if (h && !state.ownedWeapons.includes(h.starterWeapon)) state.ownedWeapons.push(h.starterWeapon);
          drawStrip();
        };
      });
    };
    drawStrip();
    document.getElementById('title-player-name').value = state.player.name;
    document.getElementById('btn-start-solo').onclick = () => startGame(false);
    document.getElementById('btn-start-multi').onclick = () => startGame(true);

    // Register Offline PWA Service Worker
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
