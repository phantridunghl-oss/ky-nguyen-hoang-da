window.KNG = window.KNG || {};

(function() {
  const T = {};

  T.canTame = function(playerLv, spec) {
    if (playerLv < spec.tameLv) {
      return { ok: false, reason: `Cần đạt Lv.${spec.tameLv} để thuần hóa ${spec.name}! (Hiện tại Lv.${playerLv})` };
    }
    return { ok: true };
  };

  T.createPetRecord = function(spec, lv, element) {
    const mult = 1 + (lv - 1) * 0.12 + (element ? 0.25 : 0);
    const maxHp = Math.round(spec.hp * mult);
    return {
      uid: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
      creatureId: spec.id,
      name: (element ? window.KNG.ELEMENTS[element].name + ' ' : '') + spec.name,
      habitat: spec.habitat,
      mecha: !!spec.mecha,
      element: element || null,
      lv: lv || 1,
      exp: 0,
      maxExp: Math.round(60 * Math.pow(1.16, (lv || 1) - 1)),
      statPts: 0,
      stats: { hp: 0, atk: 0, def: 0, spd: 0, sta: 0 },
      hp: maxHp,
      maxHp: maxHp,
      atk: Math.round(spec.atk * mult),
      spd: spec.spd,
      saddle: false,
      x: 0, y: 0
    };
  };

  T.grantPetExp = function(pet, amount, toastFn) {
    if (!pet) return;
    pet.exp += amount;
    while (pet.exp >= pet.maxExp && pet.lv < 100) {
      pet.exp -= pet.maxExp;
      pet.lv += 1;
      pet.statPts += 3; // +3 stat points per level!
      pet.maxExp = Math.round(60 * Math.pow(1.16, pet.lv - 1));
      pet.maxHp += 18;
      pet.hp = pet.maxHp;
      pet.atk += 4;
      if (toastFn) toastFn(`🐾 ${pet.name} lên Lv.${pet.lv}! (+3 điểm chỉ số)`, 'good');
    }
  };

  T.allocatePetStat = function(pet, stat) {
    if (!pet || pet.statPts <= 0) return false;
    pet.statPts -= 1;
    pet.stats[stat] = (pet.stats[stat] || 0) + 1;
    if (stat === 'hp') { pet.maxHp += 24; pet.hp += 24; }
    if (stat === 'atk') { pet.atk += 5; }
    if (stat === 'spd') { pet.spd += 6; }
    return true;
  };

  T.equipSaddle = function(pet, state) {
    const need = pet.habitat === 'air' ? 'saddle_air' : pet.habitat === 'water' ? 'saddle_water' : 'saddle_land';
    if (pet.saddle) return { ok: false, msg: 'Thú đã có yên cưỡi!' };
    if ((state.inv[need] || 0) <= 0) {
      return { ok: false, msg: `Cần ${window.KNG.ITEMS[need].name} (chế tạo ở Bàn Chế Tạo)!` };
    }
    state.inv[need] -= 1;
    pet.saddle = true;
    return { ok: true, msg: `Đã gắn ${window.KNG.ITEMS[need].name} cho ${pet.name}!` };
  };

  // Attempt 1 of 4 taming methods directly on a wild creature
  T.interactWild = function(entity, state, api) {
    const spec = entity.spec;
    const chk = T.canTame(state.player.lv, spec);
    if (!chk.ok) { api.toast(chk.reason, 'bad'); return true; }

    // Method 1: Capture Baby with Capsule
    if (entity.isBaby && spec.method === 'baby') {
      if ((state.inv.capsule || 0) <= 0) { api.toast('Cần Viên Nang Thu Thú để bắt con non!', 'bad'); return true; }
      state.inv.capsule -= 1;
      entity.dead = true;
      api.addTamedPet(spec, entity.lv, entity.element, 'Bắt con non');
      return true;
    }

    // Method 2: Tranquilized -> Feed Meat/Berry until 100%
    if (entity.sleeping) {
      const food = (state.inv.meat || 0) > 0 ? 'meat' : (state.inv.berry || 0) > 0 ? 'berry' : null;
      if (!food) { api.toast('Cần Thịt Tươi hoặc Quả Dại để cho thú ăn!', 'bad'); return true; }
      state.inv[food] -= 1;
      entity.tameProg = (entity.tameProg || 0) + (food === 'meat' ? 50 : 35);
      api.floater(entity.x, entity.y - 24, `Thuần hóa ${Math.min(100, entity.tameProg)}%`, '#8cff9d');
      if (entity.tameProg >= 100) {
        entity.dead = true;
        api.addTamedPet(spec, entity.lv, entity.element, 'Gây mê & Cho ăn');
      }
      return true;
    }

    // Method 4: EMP-disabled Mecha Beast -> Hack with Tech Scrap / Energy Core
    if (entity.hackable && entity.mecha) {
      if ((state.inv.tech_scrap || 0) < 3) { api.toast('Cần 3 Phế Liệu Thép để hack Thú Cơ Khí!', 'bad'); return true; }
      state.inv.tech_scrap -= 3;
      entity.dead = true;
      api.addTamedPet(spec, entity.lv, entity.element, 'Hack EMP');
      return true;
    }

    return false;
  };

  window.KNG.Taming = T;
})();
