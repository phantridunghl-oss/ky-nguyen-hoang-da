window.KNG = window.KNG || {};

(function() {
  const T = {};

  T.MOVE_MODES = [
    { id: 'follow', label: 'Đi theo', icon: '🐾' },
    { id: 'stay', label: 'Đứng yên', icon: '⚓' },
    { id: 'wander', label: 'Đi dạo', icon: '👣' }
  ];
  T.FOLLOW_DISTS = [
    { id: 'near', label: 'Gần', px: 54 },
    { id: 'med', label: 'Vừa', px: 96 },
    { id: 'far', label: 'Xa', px: 155 }
  ];
  T.COMBAT_STANCES = [
    { id: 'attack_target', label: 'Đánh theo chủ', icon: '🎯' },
    { id: 'neutral', label: 'Trung lập', icon: '⚖️' },
    { id: 'passive', label: 'Thụ động', icon: '🛡️' },
    { id: 'aggressive', label: 'Chủ động săn', icon: '⚔️' }
  ];

  T.getBehaviorIcons = function(pet) {
    if (!pet) return '';
    const mm = T.MOVE_MODES.find(x => x.id === (pet.moveMode || 'follow')) || T.MOVE_MODES[0];
    const cs = T.COMBAT_STANCES.find(x => x.id === (pet.combatStance || 'neutral')) || T.COMBAT_STANCES[1];
    return `${mm.icon}${cs.icon}`;
  };

  T.setFlockBehavior = function(pets, opts, px, py) {
    (pets || []).forEach(pet => {
      if (opts.moveMode) {
        pet.moveMode = opts.moveMode;
        if (opts.moveMode === 'stay' || opts.moveMode === 'wander') {
          pet.anchorX = pet.x || px; pet.anchorY = pet.y || py;
        }
      }
      if (opts.followDist) pet.followDist = opts.followDist;
      if (opts.combatStance) pet.combatStance = opts.combatStance;
    });
  };

  T.canTame = function(playerLv, spec) {
    const req = spec.requiredLevel || spec.tameLv || 1;
    if (playerLv < req) {
      return { ok: false, reason: `Cần đạt Lv.${req} để thuần hóa ${spec.name}! (Hiện tại Lv.${playerLv})` };
    }
    return { ok: true };
  };

  T.createPetRecord = function(spec, lv, element, effBonus) {
    const eff = effBonus !== undefined ? effBonus : 1.0;
    const mult = 1 + (lv - 1) * 0.045 + (element ? 0.35 : 0) + (eff - 0.7) * 0.3;
    const maxHp = Math.round(spec.hp * mult);
    return {
      uid: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      creatureId: spec.id,
      name: (element ? window.KNG.ELEMENTS[element].name + ' ' : '') + spec.name,
      habitat: spec.habitat, mecha: !!spec.mecha, element: element || null,
      lv: lv || 1, exp: 0, maxExp: Math.round(60 * Math.pow(1.07, (lv || 1) - 1)),
      statPts: 0, stats: { hp: 0, atk: 0, def: 0, spd: 0, sta: 0 },
      hp: maxHp, maxHp, atk: Math.round(spec.atk * mult), spd: spec.spd,
      saddle: false, hatched: false, imprinted: false, eff: Math.round(eff * 100),
      // New Tamed Behavior & Stances
      moveMode: 'follow', followDist: 'med', combatStance: 'neutral',
      anchorX: 0, anchorY: 0, gatherCd: 4, breedCd: 20,
      x: 0, y: 0
    };
  };

  T.grantPetExp = function(pet, amount, toastFn) {
    if (!pet) return;
    pet.exp += amount;
    while (pet.exp >= pet.maxExp && pet.lv < 450) {
      pet.exp -= pet.maxExp; pet.lv += 1; pet.statPts += 2;
      pet.maxExp = Math.round(60 * Math.pow(1.07, Math.min(pet.lv, 450) - 1));
      pet.maxHp += 16; pet.hp = pet.maxHp; pet.atk += 4;
      if (toastFn) toastFn(`🐾 ${pet.name} lên Lv.${pet.lv}! (+2 Điểm Tiềm Năng)`, 'good');
    }
  };

  T.allocatePetStat = function(pet, stat) {
    if (!pet || pet.statPts <= 0) return false;
    pet.statPts -= 1; pet.stats[stat] = (pet.stats[stat] || 0) + 1;
    if (stat === 'hp') { pet.maxHp += 26; pet.hp += 26; }
    if (stat === 'atk') pet.atk += 5;
    if (stat === 'spd') pet.spd += 7;
    return true;
  };

  T.imprintPet = function(pet) {
    if (!pet || pet.imprinted) return false;
    pet.imprinted = true; pet.maxHp = Math.round(pet.maxHp * 1.2); pet.hp = pet.maxHp;
    pet.atk = Math.round(pet.atk * 1.2); pet.spd = Math.round(pet.spd * 1.12);
    return true;
  };

  T.equipSaddle = function(pet, state) {
    if (pet.saddle) return { ok: false, msg: 'Thú đã có yên cưỡi!' };
    const need = pet.habitat === 'air' ? 'saddle_air' : pet.habitat === 'water' ? 'saddle_water' : 'saddle_land';
    if ((state.inv.saddle_quantum || 0) > 0) {
      state.inv.saddle_quantum -= 1; pet.saddle = true;
      return { ok: true, msg: `Đã gắn Yên Quang Tử cho ${pet.name}!` };
    }
    if ((state.inv[need] || 0) <= 0) return { ok: false, msg: `Cần ${window.KNG.ITEMS[need].name} (hoặc Yên Quang Tử)!` };
    state.inv[need] -= 1; pet.saddle = true;
    return { ok: true, msg: `Đã gắn ${window.KNG.ITEMS[need].name} cho ${pet.name}!` };
  };

  T.feedSleeping = function(entity, foodId, state, api) {
    const it = window.KNG.ITEMS[foodId];
    if (!it || (state.inv[foodId] || 0) <= 0) return;
    state.inv[foodId] -= 1;
    if (foodId === 'narcotic') {
      const mT = entity.maxTorpor || 100;
      entity.torpor = Math.min(mT, (entity.torpor || 0) + it.torporFill);
      api.toast(`🧪 Đã bơm Thuốc Gây Mê (+${it.torporFill} Torpor)!`, 'info'); return;
    }
    const isPref = entity.spec.preferredFood === foodId;
    const auraBonus = state.tameAuraTimer > 0 ? 1.25 : 1.0;
    const boostBonus = state.tameBoostTimer > 0 ? 2.0 : 1.0;
    const statBonus = 1 + (state.player.stats.tame || 0) * 0.04;
    const progAdd = Math.round((it.tamePower || 25) * (isPref ? 1.45 : 0.8) * auraBonus * boostBonus * statBonus);
    if (!isPref) entity.tameEff = Math.max(25, (entity.tameEff || 100) - Math.round((1 - (it.effKeep || 0.75)) * 28));
    entity.tameProg = Math.min(100, (entity.tameProg || 0) + progAdd);
    api.floater(entity.x, entity.y - 28, `+${progAdd}% (${isPref ? 'Ưa thích!' : 'Thường'})`, '#8cff9d');
    if (entity.tameProg >= 100) {
      entity.dead = true; api.closeModal();
      api.addTamedPet(entity.spec, entity.lv, entity.element, `Thuần hóa (${entity.tameEff || 100}% HQ)`, (entity.tameEff || 100) / 100);
    }
  };

  T.interactWild = function(entity, state, api) {
    const spec = entity.spec;
    const chk = T.canTame(state.player.lv, spec);
    if (!chk.ok) { api.toast(chk.reason, 'bad'); return true; }
    if (entity.isBaby) {
      if ((state.inv.capsule || 0) <= 0) { api.toast('Cần Viên Nang Thu Thú để bắt con non!', 'bad'); return true; }
      state.inv.capsule -= 1; entity.dead = true;
      api.addTamedPet(spec, entity.lv, entity.element, 'Bắt con non', 1.0); return true;
    }
    if (entity.sleeping) { api.openDinoInv(entity); return true; }
    if (entity.hackable && entity.mecha) {
      if ((state.inv.hacker_tool || 0) <= 0) { api.toast('Cần Bộ Giải Mã Thú Cơ Khí để hack!', 'bad'); return true; }
      state.inv.hacker_tool -= 1; entity.dead = true;
      api.addTamedPet(spec, entity.lv, entity.element, 'Giải mã EMP', 1.0); return true;
    }
    return false;
  };

  window.KNG.Taming = T;
})();
