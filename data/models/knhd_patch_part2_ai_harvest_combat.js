/**
 * ============================================================================
 * GÓI 2/3: data/models/knhd_patch_part2_ai_harvest_combat.js (v1.4.5)
 * ============================================================================
 * Bao gồm 3 Hệ thống Gameplay & Chiến đấu cốt lõi:
 *  1. Sửa triệt để lỗi AI Sinh vật không tấn công khi săn mồi / bị đánh / phòng vệ
 *  2. Edge-to-Edge Reach vượt khe đẩy hitbox cứng của 2 sinh vật lớn
 *  3. Khóa Công cụ & Thú chuyên dụng khi Thu hoạch Gỗ cứng, Đá, Quặng & Pha lê/Hắc diện
 */
(function (global) {
  'use strict';

  global.KNG = global.KNG || {};

  // ==========================================================================
  // 1. SỬA TRIỆT ĐỂ LỖI AI SINH VẬT KHÔNG TẤN CÔNG (SĂN MỒI / BỊ ĐÁNH / PET)
  // ==========================================================================
  const CreatureCombatAIFixer = {
    sanitizeCreatureCombatState(creature) {
      if (!creature) return;
      if (!Number.isFinite(creature.attackCooldown) || creature.attackCooldown < 0) creature.attackCooldown = 0;
      if (!Number.isFinite(creature.atkCd) || creature.atkCd < 0) creature.atkCd = 0;
      if (!Number.isFinite(creature.aggroLoseTimer)) creature.aggroLoseTimer = 0;

      if (!Array.isArray(creature.attacks) || creature.attacks.length === 0) {
        const tier = creature.sizeTier || (creature.spec && creature.spec.sizeTier) || 2;
        creature.attacks = [
          {
            id: 'bite_or_headbutt',
            part: 'front',
            damageMult: 1.0,
            cooldown: tier >= 4 ? 1.15 : (tier === 3 ? 0.95 : 0.78),
            extraReach: 24 + tier * 8
          }
        ];
        if (tier >= 3) {
          creature.attacks.push({
            id: 'tail_or_stomp',
            part: 'rear',
            damageMult: 0.9,
            cooldown: 1.45,
            extraReach: 28 + tier * 8
          });
        }
      }
    },

    onCreatureDamaged(victim, attacker) {
      if (!victim || !attacker || victim === attacker || victim.hp <= 0) return;
      this.sanitizeCreatureCombatState(victim);

      if (victim.isSleeping) { victim.isSleeping = false; victim.sleepTimer = 0; }
      if (victim.sleeping && !victim.torpor) victim.sleeping = false;

      if (victim.isTamed && (victim.stance === 'passive' || victim.behavior === 'passive' || victim.combatStance === 'passive')) {
        return;
      }

      const diet = victim.diet || (victim.spec && victim.spec.diet) || 'carn';
      const tier = victim.sizeTier || (victim.spec && victim.spec.sizeTier) || 1;
      const isTimidPrey = Boolean(
        victim.fleeOnly || ((diet === 'herb' || diet === 'herbivore' || diet === 'passive') && tier === 1 && !victim.canFightBack)
      );
      if (isTimidPrey && !victim.isTamed) {
        victim.aiState = 'flee';
        victim.fleeFrom = attacker;
        victim.fleeTimer = Math.max(victim.fleeTimer || 0, 5.0);
        return;
      }

      victim.target = attacker;
      victim.combatTarget = attacker;
      victim.returnToHome = false;
      victim.aiState = 'chase_attack';
      victim.state = 'COMBAT';
      victim.provoked = Math.max(victim.provoked || 0, 12);
      victim.aggroLoseTimer = 12.0;
    },

    isWithinEdgeReach(attacker, target, myR, targetR, extraReach) {
      if (!attacker || !target) return false;
      const centerDist = Math.hypot((target.x || 0) - (attacker.x || 0), (target.y || 0) - (attacker.y || 0));
      const edgeGap = Math.max(0, centerDist - ((myR || 16) + (targetR || 14)));
      return edgeGap <= (extraReach || 36) + 12;
    },

    updateAICombatTick(dt, creature, findNearestPreyFn, executeAttackHitFn) {
      if (!creature || creature.hp <= 0 || creature.isUnconscious || creature.sleeping || creature.hackable || creature.isSleeping || creature.isMountedByPlayer) return;
      this.sanitizeCreatureCombatState(creature);
      if (creature.attackCooldown > 0) creature.attackCooldown = Math.max(0, creature.attackCooldown - dt);

      let target = creature.combatTarget || creature.target;
      if (target && (target.hp <= 0 || target.removed || target.isDead || target.dead || target.sleeping || target.hackable)) {
        target = creature.combatTarget = creature.target = null;
      }

      if (!target && typeof findNearestPreyFn === 'function') {
        const shouldHunt = (!creature.isTamed && (creature.isAggressive || creature.diet === 'carnivore' || creature.diet === 'carn')) ||
                           (creature.isTamed && (creature.stance === 'aggressive' || creature.combatStance === 'aggressive'));
        if (shouldHunt) {
          creature.huntScanTimer = (creature.huntScanTimer || 0) - dt;
          if (creature.huntScanTimer <= 0) {
            creature.huntScanTimer = 0.45;
            const found = findNearestPreyFn(creature);
            if (found) {
              target = creature.combatTarget = creature.target = found;
              creature.aiState = 'chase_attack';
              creature.aggroLoseTimer = 10.0;
            }
          }
        }
      }
      if (!target) return;

      const dx = target.x - creature.x, dy = target.y - creature.y;
      const centerDist = Math.hypot(dx, dy);
      creature.aggroLoseTimer = Math.max(0, creature.aggroLoseTimer - dt);
      if (centerDist > 1350 && creature.aggroLoseTimer <= 0) {
        creature.combatTarget = creature.target = null;
        creature.aiState = 'idle';
        return;
      }

      const myR = Math.max(14, creature.colliderRadius || creature.hitboxRadius || creature.radius || ((creature.sizeTier || 2) * 14));
      const targetR = Math.max(12, target.colliderRadius || target.hitboxRadius || target.radius || ((target.sizeTier || 1) * 13));
      const edgeGap = Math.max(0, centerDist - (myR + targetR));

      const angleToTarget = Math.atan2(dy, dx);
      const facingAngle = typeof creature.angle === 'number' ? creature.angle : angleToTarget;
      let angleDiff = Math.abs(angleToTarget - facingAngle);
      if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

      const rearSkill = creature.attacks.find((a) => a.part === 'rear');
      const frontSkill = creature.attacks[0];
      const chosenSkill = (rearSkill && angleDiff > Math.PI * 0.65) ? rearSkill : frontSkill;
      const effectiveReach = (chosenSkill.extraReach || 32) + 10;

      creature.angle = angleToTarget;
      if (Math.abs(dx) >= Math.abs(dy)) creature.dir = dx >= 0 ? 'right' : 'left';
      else creature.dir = dy >= 0 ? 'down' : 'up';

      if (edgeGap <= effectiveReach) {
        if (creature.attackCooldown <= 0) {
          creature.attackCooldown = chosenSkill.cooldown || 0.95;
          creature.animState = 'attack';
          creature.attackAnimTimer = 0.32;
          if (typeof executeAttackHitFn === 'function') executeAttackHitFn(creature, target, chosenSkill);
        }
      } else if (centerDist > 0.001) {
        creature.aiState = 'chase_attack';
        creature.aiMoveDirX = dx / centerDist;
        creature.aiMoveDirY = dy / centerDist;
      }
    }
  };

  // ==========================================================================
  // 2. KHÓA CÔNG CỤ & THÚ CHUYÊN DỤNG KHI KHAI THÁC TÀI NGUYÊN CHUẨN ARK
  // ==========================================================================
  const RESOURCE_NODE_RULES = {
    loose_stone: {
      minTier: 0,
      requiredToolClasses: ['hand', 'pick', 'axe', 'any'],
      lockMessage: ''
    },
    bush_fiber: {
      minTier: 0,
      requiredToolClasses: ['hand', 'sickle', 'axe', 'pick', 'dino_herbivore', 'dino_lumber', 'dino_miner', 'any'],
      lockMessage: ''
    },
    tree_wood: {
      minTier: 0,
      requiredToolClasses: ['hand', 'axe', 'pick', 'dino_lumber', 'dino_herbivore', 'any'],
      lockMessage: ''
    },
    hardwood_tree: {
      minTier: 1,
      requiredToolClasses: ['axe', 'dino_lumber'],
      lockMessage: '🔒 Cần Rìu (Đá/Sắt trở lên) hoặc Thú Chặt Gỗ để đốn Gỗ Cứng!'
    },
    stone_rock: {
      minTier: 1,
      requiredToolClasses: ['pick', 'axe', 'dino_miner'],
      lockMessage: '🔒 Cần Cuốc/Rìu (Đá/Sắt) hoặc Thú Đập Đá (Ankylo/Tê Giác)!'
    },
    metal_ore: {
      minTier: 1,
      requiredToolClasses: ['pick', 'dino_miner'],
      lockMessage: '🔒 Cần Cuốc (Đá/Sắt) hoặc Ankylosaurus để khai thác Quặng Kim Loại!'
    },
    crystal_obsidian: {
      minTier: 2,
      requiredToolClasses: ['pick', 'dino_miner_t2'],
      lockMessage: '🔒 Cần Cuốc Sắt (Tier 2+) hoặc Ankylosaurus/Thú Cơ Khí để khai thác Pha Lê / Hắc Diện / Phế Tích!'
    }
  };

  const PROP_TO_RULE = {
    loose_stone: 'loose_stone',
    bush: 'bush_fiber', tall_grass: 'bush_fiber', glow_shroom: 'bush_fiber',
    pine: 'tree_wood', oak: 'tree_wood', autumn: 'tree_wood', sakura: 'tree_wood',
    willow: 'tree_wood', bamboo: 'tree_wood', palm: 'tree_wood', dead_tree: 'tree_wood', moss_log: 'tree_wood',
    big_green: 'hardwood_tree', big_snow: 'hardwood_tree',
    rock: 'stone_rock', vine_rock: 'stone_rock',
    metal_node: 'metal_ore', sulfur: 'metal_ore',
    crystal_node: 'crystal_obsidian', obsidian_node: 'crystal_obsidian', ruin_scrap: 'crystal_obsidian', alloy: 'crystal_obsidian'
  };

  const LUMBER_DINOS = new Set(['giant_beaver', 'mammoth', 'triceratops', 'stego', 'woolly_rhino']);
  const MINER_DINOS = new Set(['ankylosaurus', 'woolly_rhino', 'mammoth', 'triceratops', 'mecha_stego', 'aether_trike']);
  const MINER_T2_DINOS = new Set(['ankylosaurus', 'mecha_stego', 'aether_trike', 'mecha_spino', 'aether_rex']);

  const HarvestValidator = {
    classifyTool(weapon, mountSpec) {
      if (mountSpec && mountSpec.id) {
        const id = mountSpec.id;
        if (MINER_T2_DINOS.has(id)) return { toolClass: 'dino_miner_t2', classes: ['dino_miner_t2', 'dino_miner', 'dino_lumber', 'dino_herbivore'], tier: 3, isMount: true };
        if (MINER_DINOS.has(id)) return { toolClass: 'dino_miner', classes: ['dino_miner', 'dino_lumber', 'dino_herbivore'], tier: 2, isMount: true };
        if (LUMBER_DINOS.has(id)) return { toolClass: 'dino_lumber', classes: ['dino_lumber', 'dino_herbivore'], tier: 2, isMount: true };
        if (mountSpec.diet === 'herb' || mountSpec.diet === 'passive') return { toolClass: 'dino_herbivore', classes: ['dino_herbivore'], tier: 1, isMount: true };
        return { toolClass: 'any', classes: ['any'], tier: 0, isMount: true };
      }
      const wid = (weapon && weapon.id) || 'fists';
      if (wid === 'iron_pick') return { toolClass: 'pick', classes: ['pick'], tier: 2, isMount: false };
      if (wid === 'stone_pick') return { toolClass: 'pick', classes: ['pick'], tier: 1, isMount: false };
      if (wid === 'iron_axe') return { toolClass: 'axe', classes: ['axe'], tier: 2, isMount: false };
      if (wid === 'stone_axe') return { toolClass: 'axe', classes: ['axe'], tier: 1, isMount: false };
      if (wid === 'fists' || !weapon) return { toolClass: 'hand', classes: ['hand'], tier: 0, isMount: false };
      return { toolClass: 'any', classes: ['any'], tier: 0, isMount: false };
    },

    checkCanHarvest(propKind, weapon, mountSpec) {
      const ruleKey = PROP_TO_RULE[propKind] || 'tree_wood';
      const rule = RESOURCE_NODE_RULES[ruleKey];
      const toolInfo = this.classifyTool(weapon, mountSpec);
      if (!rule || rule.minTier === 0) return { ok: true, rule, toolInfo };
      const hasClass = toolInfo.classes.some((c) => rule.requiredToolClasses.includes(c));
      if (!hasClass || toolInfo.tier < rule.minTier) {
        return { ok: false, lockMessage: rule.lockMessage || '🔒 Cần công cụ phù hợp hơn!', rule, toolInfo };
      }
      return { ok: true, rule, toolInfo };
    }
  };

  global.KNG.PatchPart2V144 = {
    CreatureCombatAIFixer,
    RESOURCE_NODE_RULES,
    PROP_TO_RULE,
    HarvestValidator
  };
})(typeof window !== 'undefined' ? window : globalThis);
