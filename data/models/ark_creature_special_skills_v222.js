// ============================================================================
// KỶ NGUYÊN HOANG DÃ — KỸ NĂNG ĐẶC BIỆT THEO LOÀI & ĐỘI HÌNH 5–20 THÚ (v2.2.2)
// File: data/models/ark_creature_special_skills_v222.js
// Quy chuẩn: 0% ctx.shadowBlur, imageSmoothingEnabled = false, Offscreen Cache
// ============================================================================
(function initArkCreatureSkillsV222(root) {
  'use strict';

  const KNG = (root.KNG = root.KNG || {});
  if (KNG.ArkCreatureSkillsV222 && KNG.ArkCreatureSkillsV222._installed) {
    return;
  }

  const VERSION = '2.2.2';
  const MAX_DEPLOYED_PETS = 20;
  const MAX_ACTIVE_DOMAINS = 6;
  const PACK_TICK_INTERVAL = 0.4;
  const AI_GLOBAL_SKILL_CD = 0.35;

  const PACK_HUNTERS = new Set([
    'raptor', 'deinonychus', 'sabertooth', 'compy',
    'allosaurus', 'megalodon', 'chrono_raptor'
  ]);
  const ARMOR_FORMATION = new Set([
    'triceratops', 'stego', 'woolly_rhino'
  ]);

  const SKILL_DEFS = {
    // HỒI MÁU ĐỒNG MINH
    unicorn: {
      id: 'unicorn_heal', name: 'Quang Vòng Hồi Phục', icon: '✨', cd: 14, aiCd: 15, staCost: 24,
      color: '#fff4a3', range: 280, category: 'heal',
      desc: 'Hồi 14% Máu tối đa & xóa Độc/Cháy cho chủ và đồng minh trong 280px.'
    },
    phoenix: {
      id: 'phoenix_rebirth', name: 'Lửa Tái Sinh', icon: '🔥', cd: 16, aiCd: 17, staCost: 28,
      color: '#ff7a2e', range: 250, category: 'heal',
      desc: 'Hồi 10% Máu tối đa trong 5s cho đồng minh (250px) & mở Biển Lửa đốt địch.'
    },
    // BUFF SÁT THƯƠNG ĐỒNG MINH
    trex: {
      id: 'trex_roar', name: 'Tiếng Gầm Bá Chủ', icon: '🦖', cd: 15, aiCd: 16, staCost: 24,
      color: '#ff9a36', range: 320, category: 'buff_atk',
      desc: 'Tăng +25% Sát Thương cho chủ và đồng minh trong 320px suốt 10s.'
    },
    giganotosaurus: {
      id: 'giga_rage', name: 'Gầm Cuồng Nộ', icon: '💢', cd: 16, aiCd: 17, staCost: 30,
      color: '#ff4757', range: 300, minRange: 0, category: 'buff_atk',
      desc: 'Tăng +35% Sát Thương & +15% tốc đánh trong 8s cho đồng minh trong 300px.'
    },
    // BUFF GIẢM SÁT THƯƠNG ĐỒNG MINH
    mammoth: {
      id: 'mammoth_guard', name: 'Rống Hộ Vệ', icon: '🛡️', cd: 15, aiCd: 16, staCost: 24,
      color: '#7cd8ff', range: 300, category: 'buff_dr',
      desc: 'Giảm 25% ST nhận vào (10s) cho đồng minh 300px & giảm 20% ATK địch trúng sóng âm.'
    },
    aether_trike: {
      id: 'aether_ward', name: 'Trường Lực Aether', icon: '💠', cd: 16, aiCd: 17, staCost: 28,
      color: '#2ae8ff', range: 300, category: 'buff_dr',
      desc: 'Giảm 30% ST nhận vào (9s) & tạo khiên 15% Máu tối đa cho đồng minh (300px).'
    },
    // TÀNG HÌNH & ĐÁNH LÉN
    rock_drake: {
      id: 'drake_cloak', name: 'Ngụy Trang Quang Học', icon: '👁️', cd: 16, aiCd: 17, staCost: 24,
      color: '#6ff7ff', range: 260, category: 'stealth',
      desc: 'Tàng hình 6s (địch mất mục tiêu), đòn kế tiếp gây 2.2x chí mạng.'
    },
    swamp_spider: {
      id: 'spider_veil', name: 'Ẩn Thân Độc Ảnh', icon: '🕷️', cd: 14, aiCd: 15, staCost: 22,
      color: '#9eff57', range: 270, minRange: 0, category: 'stealth',
      desc: 'Tàng hình 4s, đòn kế tiếp gây 1.7x Sát Thương kèm Độc nặng.'
    },
    // LAO LƯỚT TỐC ĐỘ CAO (không dịch chuyển tức thời)
    chrono_raptor: {
      id: 'chrono_blink', name: 'Lao Lướt Thời Không', icon: '⏱️', cd: 10, aiCd: 11, staCost: 22,
      color: '#2ae8ff', range: 240, minRange: 0, category: 'dash',
      desc: 'Lao lướt tốc độ cao (0.30s, ≤240px) để lại dư ảnh xanh & chém 1.65x ST.'
    },
    griffin: {
      id: 'griffin_dive', name: 'Lao Bổ Không Gian', icon: '🦅', cd: 11, aiCd: 12, staCost: 24,
      color: '#ffe169', range: 270, minRange: 0, category: 'dash',
      desc: 'Lao bổ nhanh (0.34s, ≤270px) tạo sóng xung kích diện rộng khi dừng.'
    },
    // BẮN TIA NĂNG LƯỢNG
    aether_rex: {
      id: 'aether_beam', name: 'Tia Hủy Diệt Aether', icon: '⚡', cd: 12, aiCd: 13, staCost: 34,
      color: '#2ae8ff', range: 390, minRange: 0, category: 'beam',
      desc: 'Tia năng lượng 390px xuyên thẳng gây 2.4x ATK & trừ 20% giáp địch (6s).'
    },
    mecha_spino: {
      id: 'plasma_beam', name: 'Tia Plasma Hạt Nhân', icon: '☢️', cd: 11, aiCd: 12, staCost: 32,
      color: '#00f7ff', range: 370, minRange: 0, category: 'beam',
      desc: 'Tia plasma 370px xuyên mục tiêu gây 2.1x ATK, sốc điện & làm chậm.'
    },
    recon_drone: {
      id: 'laser_scan', name: 'Tia Quét Laser', icon: '📡', cd: 9, aiCd: 10, staCost: 20,
      color: '#ff5e7e', range: 300, minRange: 0, category: 'beam',
      desc: 'Tia laser 300px đánh dấu mục tiêu (+15% ST nhận vào suốt 8s).'
    },
    // KHỐNG CHẾ & HIỆU ỨNG BẤT LỢI
    pachy: {
      id: 'pachy_stun', name: 'Húc Sọ Choáng Váng', icon: '💥', cd: 11, aiCd: 12, staCost: 20,
      color: '#ffd27d', range: 170, minRange: 0, category: 'cc',
      desc: 'Gây 1.5x ATK & làm choáng 1.3s (quái thường miễn choáng 3.5s, Boss 6s).'
    },
    electric_ray: {
      id: 'ray_shock', name: 'Phóng Điện Tê Liệt', icon: '⚡', cd: 12, aiCd: 13, staCost: 22,
      color: '#ffe545', range: 190, minRange: 0, category: 'cc',
      desc: 'Choáng 1.4s kèm sốc điện & mở Điện Trường trong 5s.'
    },
    ankylosaurus: {
      id: 'anky_shatter', name: 'Chùy Đuôi Vỡ Giáp', icon: '🔨', cd: 12, aiCd: 13, staCost: 24,
      color: '#f5b041', range: 175, minRange: 0, category: 'cc',
      desc: 'Choáng 1.3s & làm vỡ 25% giáp địch trong 6s.'
    },
    tusoteuthis: {
      id: 'tuso_crush', name: 'Xúc Tu Hút Huyết', icon: '🦑', cd: 14, aiCd: 15, staCost: 26,
      color: '#c46bff', range: 210, minRange: 0, category: 'cc',
      desc: 'Choáng 1.5s & hồi lại 15% Máu tối đa.'
    },
    dilo: {
      id: 'dilo_venom', name: 'Nọc Độc Mù Mắt', icon: '☠️', cd: 10, aiCd: 11, staCost: 16,
      color: '#8cff42', range: 250, minRange: 0, category: 'debuff',
      desc: 'Phun độc làm chậm & rút máu kẻ địch.'
    },
    emperor_scorp: {
      id: 'scorp_sting', name: 'Ngòi Độc Hoàng Đế', icon: '🦂', cd: 11, aiCd: 12, staCost: 20,
      color: '#b8ff38', range: 185, minRange: 0, category: 'debuff',
      desc: 'Chích độc nặng 3 tầng kèm sát thương bùng nổ.'
    },
    ice_wyvern: {
      id: 'wyvern_blizzard', name: 'Bão Tuyết Vĩnh Cửu', icon: '❄️', cd: 15, aiCd: 16, staCost: 30,
      color: '#7be8ff', range: 260, minRange: 0, category: 'domain',
      desc: 'Làm chậm 50%, đóng băng 1.4s & mở Bão Tuyết (r=200, 6s).'
    },
    fire_drake: {
      id: 'drake_inferno', name: 'Hơi Thở Long Hỏa', icon: '🔥', cd: 12, aiCd: 13, staCost: 28,
      color: '#ff5e1f', range: 280, minRange: 0, category: 'debuff',
      desc: 'Thổi luồng lửa diện rộng thiêu đốt kẻ địch.'
    },
    lava_beetle: {
      id: 'beetle_magma', name: 'Bộc Phá Dung Nham', icon: '🌋', cd: 12, aiCd: 13, staCost: 22,
      color: '#ff6e24', range: 280, minRange: 0, category: 'debuff',
      desc: 'Nổ dung nham xung quanh gây bỏng nặng.'
    },
    cerberus: {
      id: 'cerberus_hell', name: 'Lãnh Địa Hỏa Ngục', icon: '🔥', cd: 15, aiCd: 16, staCost: 28,
      color: '#ff4221', range: 220, category: 'domain',
      desc: 'Đốt cháy & mở Hỏa Ngục (r=190, 6s) trừ 15% giáp địch.'
    },
    crystal_drake: {
      id: 'crystal_shard_aegis', name: 'Gai Tinh Thể & Giáp Pha Lê', icon: '💠', cd: 12, aiCd: 13, staCost: 26,
      color: '#38bdf8', range: 270, minRange: 0, category: 'shield',
      desc: 'Bắn chùm gai tinh thể (1.6x ATK) & bật Giáp Pha Lê giảm 35% ST (6s).'
    },
    magma_wyvern: {
      id: 'magma_wyvern_torrent', name: 'Luồng Lửa Hỏa Nham', icon: '🌋', cd: 13, aiCd: 14, staCost: 30,
      color: '#ea580c', range: 320, minRange: 0, category: 'domain',
      desc: 'Phun luồng lửa dung nham (1.85x ATK) thiêu đốt & mở Vùng Hỏa Nham (r=205, 6s).'
    },
    glacier_wyvern: {
      id: 'glacier_wyvern_tempest', name: 'Bão Băng Hà', icon: '❄️', cd: 13, aiCd: 14, staCost: 30,
      color: '#38bdf8', range: 310, minRange: 0, category: 'domain',
      desc: 'Thổi bão băng (1.65x ATK), làm chậm 55% & đóng băng 1.5s, mở Bão Băng (r=210, 6s).'
    },
    // TẠO LỚP GIÁP CHO BẢN THÂN
    stego: {
      id: 'stego_plates', name: 'Giáp Gai Phản Chấn', icon: '🦕', cd: 14, aiCd: 15, staCost: 20,
      color: '#95e06c', range: 120, category: 'shield',
      desc: 'Giảm 45% ST nhận vào & phản 25% ST cận chiến trong 8s.'
    },
    giant_turtle: {
      id: 'turtle_shell', name: 'Mai Đá Bất Hoại', icon: '🐢', cd: 15, aiCd: 16, staCost: 20,
      color: '#6ec6ff', range: 120, category: 'shield',
      desc: 'Tạo lớp giáp hấp thụ 35% Máu tối đa trong 8s.'
    },
    mecha_stego: {
      id: 'mecha_stego_shield', name: 'Khiên Lục Giác Aether', icon: '🛡️', cd: 15, aiCd: 16, staCost: 26,
      color: '#2ae8ff', range: 140, category: 'shield',
      desc: 'Khiên năng lượng 40% Máu tối đa & miễn nhiễm choáng suốt 8s.'
    },
    // ĐIỆN TRƯỜNG
    mecha_megalodon: {
      id: 'mecha_meg_field', name: 'Bão Điện Đại Dương', icon: '⚡', cd: 13, aiCd: 14, staCost: 26,
      color: '#3cf2ff', range: 220, category: 'domain',
      desc: 'Gây 1.6x ATK & mở Điện Trường giật sét mỗi 0.5s (5s).'
    }
  };

  // ==========================================================================
  // 1. OFFSCREEN CANVAS CACHE CHO LĨNH VỰC & KHIÊN LỤC GIÁC (0% shadowBlur)
  // ==========================================================================
  const _domainCanvasCache = {};
  const _hexCanvasCache = {};

  const DOMAIN_STYLES = {
    fire_sea: { outer: '#ff511c', inner: '#ffae38', edge: '#ffe07a', accent: '#fff0c2' },
    blizzard: { outer: '#3ca8e6', inner: '#8cecff', edge: '#d8faff', accent: '#ffffff' },
    hellfire: { outer: '#c92316', inner: '#ff6026', edge: '#ffd254', accent: '#ffe599' },
    electric_field: { outer: '#1d7bff', inner: '#2ae8ff', edge: '#fff266', accent: '#ffffff' }
  };

  function getCachedDomainSprite(kind) {
    if (_domainCanvasCache[kind]) return _domainCanvasCache[kind];
    if (typeof document === 'undefined') return null;
    const sz = 160;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = false;
    const pal = DOMAIN_STYLES[kind] || DOMAIN_STYLES.fire_sea;
    const mid = sz / 2;

    // Nền elip pixel sắc nét nhiều tầng (0% shadowBlur)
    cx.fillStyle = pal.outer;
    cx.globalAlpha = 0.24;
    cx.beginPath();
    cx.ellipse(mid, mid, 72, 46, 0, 0, Math.PI * 2);
    cx.fill();

    cx.fillStyle = pal.inner;
    cx.globalAlpha = 0.28;
    cx.beginPath();
    cx.ellipse(mid, mid, 52, 33, 0, 0, Math.PI * 2);
    cx.fill();

    cx.fillStyle = pal.accent;
    cx.globalAlpha = 0.22;
    cx.beginPath();
    cx.ellipse(mid, mid, 26, 16, 0, 0, Math.PI * 2);
    cx.fill();

    // Viền đứt đoạn nét vuông kiểu HD Pixel
    cx.globalAlpha = 0.85;
    cx.strokeStyle = pal.edge;
    cx.lineWidth = 3;
    cx.setLineDash([10, 6]);
    cx.beginPath();
    cx.ellipse(mid, mid, 70, 44, 0, 0, Math.PI * 2);
    cx.stroke();
    cx.setLineDash([]);

    // Họa tiết điểm pixel đặc trưng
    cx.globalAlpha = 0.72;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = mid + Math.cos(a) * (36 + (i % 3) * 12);
      const ry = mid + Math.sin(a) * (22 + (i % 3) * 7);
      cx.fillStyle = (i % 2 === 0) ? pal.edge : pal.accent;
      cx.fillRect(Math.round(rx - 2), Math.round(ry - 2), 4, 4);
    }

    _domainCanvasCache[kind] = c;
    return c;
  }

  function getCachedHexShield(color) {
    const key = color || '#2ae8ff';
    if (_hexCanvasCache[key]) return _hexCanvasCache[key];
    if (typeof document === 'undefined') return null;
    const sz = 96;
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    const cx = c.getContext('2d');
    cx.imageSmoothingEnabled = false;
    const mid = sz / 2;
    const r = 38;

    cx.strokeStyle = key;
    cx.lineWidth = 3;
    cx.fillStyle = key;
    cx.globalAlpha = 0.16;
    cx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const vx = Math.round(mid + Math.cos(a) * r);
      const vy = Math.round(mid + Math.sin(a) * r * 0.84);
      if (i === 0) cx.moveTo(vx, vy);
      else cx.lineTo(vx, vy);
    }
    cx.closePath();
    cx.fill();
    cx.globalAlpha = 0.92;
    cx.stroke();

    // Đường sáng lục giác trong
    cx.lineWidth = 1.5;
    cx.strokeStyle = '#ffffff';
    cx.globalAlpha = 0.65;
    cx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const vx = Math.round(mid + Math.cos(a) * (r - 6));
      const vy = Math.round(mid + Math.sin(a) * (r - 6) * 0.84);
      if (i === 0) cx.moveTo(vx, vy);
      else cx.lineTo(vx, vy);
    }
    cx.closePath();
    cx.stroke();

    _hexCanvasCache[key] = c;
    return c;
  }

  // ==========================================================================
  // 2. HÀM TIỆN ÍCH BUFF / DEBUFF / KHIÊN / TÀNG HÌNH / CHOÁNG
  // ==========================================================================
  function ensureBuffs(actor) {
    if (!actor) return null;
    if (!actor._v222) actor._v222 = {};
    return actor._v222;
  }

  function addBuff(actor, key, value, durationSec) {
    const b = ensureBuffs(actor);
    if (!b) return;
    const prev = b[key];
    if (prev && prev.t > 0 && prev.val > value) {
      prev.t = Math.max(prev.t, durationSec);
      return;
    }
    b[key] = { val: value, t: durationSec };
  }

  function getBuffVal(actor, key) {
    const b = actor && actor._v222;
    if (!b || !b[key] || b[key].t <= 0) return 0;
    return Number(b[key].val) || 0;
  }

  function applySkillShield(actor, amount, durationSec, isHex) {
    const b = ensureBuffs(actor);
    if (!b) return;
    const val = Math.max(1, Math.round(amount));
    b.shield = Math.max(b.shield || 0, val);
    b.shieldTimer = Math.max(b.shieldTimer || 0, durationSec);
    if (isHex) b.hexShieldTimer = Math.max(b.hexShieldTimer || 0, durationSec);
  }

  function absorbWithSkillShield(actor, rawDmg) {
    if (!actor || rawDmg <= 0) return rawDmg;
    const b = actor._v222;
    if (!b || !b.shield || b.shield <= 0 || (b.shieldTimer || 0) <= 0) return rawDmg;
    const ab = Math.min(b.shield, rawDmg);
    b.shield -= ab;
    if (b.shield <= 0) {
      b.shield = 0;
      b.shieldTimer = 0;
    }
    return Math.max(0, rawDmg - ab);
  }

  function clearDotBadStatuses(actor, list) {
    if (!actor || !actor.statusEffects) return;
    for (let i = 0; i < list.length; i++) {
      if (actor.statusEffects[list[i]]) delete actor.statusEffects[list[i]];
    }
  }

  function healActor(actor, pctMaxHp, api) {
    if (!actor || actor.hp <= 0) return 0;
    const maxHp = Math.max(1, actor.maxHp || actor.hp || 100);
    const gain = Math.max(1, Math.round(maxHp * pctMaxHp));
    actor.hp = Math.min(maxHp, actor.hp + gain);
    if (api && api.floater) api.floater(actor.x, actor.y - 36, `+${gain} 💚`, '#5be068');
    if (api && api.spawnParticles) api.spawnParticles(actor.x, actor.y - 12, 'dot', 4, '#5be068');
    return gain;
  }

  function applyStun(ent, durationSec, state) {
    if (!ent || ent.dead || ent.isDummy) return false;
    const now = (state && state.time) || 0;
    let dur = Math.max(0.2, Number(durationSec) || 1.2);
    if (ent.isBoss) {
      if ((ent.bossStunImmuneUntil || 0) > now) return false;
      dur = dur * 0.5;
      ent.bossStunImmuneUntil = now + dur + 6.0;
    } else {
      if ((ent.stunImmuneUntil || 0) > now) return false;
      ent.stunImmuneUntil = now + dur + 3.5;
    }
    ent.stunTimer = Math.max(ent.stunTimer || 0, dur);
    return true;
  }

  function consumeAmbushForSkill(actor, skillMult, maxTotalMult) {
    const cap = Number(maxTotalMult) || 2.4;
    const sm = Math.max(0.1, Number(skillMult) || 1.0);
    const b = actor && actor._v222;
    if (!b || !b.ambushMult || b.ambushMult <= 1 || (b.ambushTimer || 0) <= 0) return 1.0;
    const rawAmb = Number(b.ambushMult) || 1.0;
    b.ambushMult = 0;
    b.ambushTimer = 0;
    b.stealthTimer = 0;
    b.ambushPoison = 0;
    const cappedTotal = Math.min(cap, sm * rawAmb);
    return Math.max(1.0, cappedTotal / sm);
  }

  function isStealthed(actor, state) {
    if (!actor) return false;
    const b = actor._v222;
    if (b && b.stealthTimer > 0) return true;
    if (state && actor === state.player && state.mounted && state.activePet) {
      const mb = state.activePet._v222;
      if (mb && mb.stealthTimer > 0) return true;
    }
    return false;
  }

  function getActorAtkMult(actor, consumeStealth, targetEnt, state, api) {
    if (!actor) return 1.0;
    let mult = 1.0;
    const atkBuff = getBuffVal(actor, 'atkBuff');
    if (atkBuff > 0) mult += atkBuff;
    const packAtk = actor._packAtkBonus || 0;
    if (packAtk > 0) mult += packAtk;

    const b = actor._v222;
    if (b && b.ambushMult && b.ambushMult > 1 && b.ambushTimer > 0) {
      mult *= b.ambushMult;
      if (consumeStealth) {
        const poisonStacks = b.ambushPoison || 0;
        b.ambushMult = 0;
        b.ambushTimer = 0;
        b.stealthTimer = 0;
        b.ambushPoison = 0;
        if (targetEnt && poisonStacks > 0 && api && api.applyStatus) {
          api.applyStatus(targetEnt, 'poison', poisonStacks, actor.uid || 'player');
        }
        if (targetEnt && api && api.floater) {
          api.floater(targetEnt.x, targetEnt.y - 48, '🗡 ĐÁNH LÉN!', '#ffd35c');
        }
      }
    }
    return mult;
  }

  function getActorAtkSpeedMult(actor) {
    if (!actor) return 1.0;
    const bonus = getBuffVal(actor, 'atkSpdBuff');
    return bonus > 0 ? (1 + bonus) : 1.0;
  }

  function getActorDrMult(actor) {
    if (!actor) return 1.0;
    let dr = getBuffVal(actor, 'drBuff');
    dr += actor._packDrBonus || 0;
    dr += actor._armorFormDr || 0;
    dr = Math.min(0.75, Math.max(0, dr));
    return 1 - dr;
  }

  function getEnemyDamageTakenMult(ent) {
    if (!ent) return 1.0;
    let bonus = 0;
    const shred = getBuffVal(ent, 'armorShred');
    const marked = getBuffVal(ent, 'marked');
    if (shred > 0) bonus += shred;
    if (marked > 0) bonus += marked;
    return 1 + Math.min(0.8, bonus);
  }

  function getEnemyAtkMult(ent) {
    if (!ent) return 1.0;
    const debuff = getBuffVal(ent, 'atkDebuff');
    return Math.max(0.4, 1 - debuff);
  }

  function handleThornsReflect(defender, attacker, incomingDmg, state, api) {
    if (!defender || !attacker || attacker.dead || incomingDmg <= 0) return;
    const thorns = getBuffVal(defender, 'thorns');
    if (thorns <= 0) return;
    const refDmg = Math.max(1, Math.round(incomingDmg * thorns));
    if (api && api.damageEntity) {
      api.damageEntity(attacker, refDmg, { attackerId: defender.uid || 'player', color: '#95e06c', isDot: true });
    }
  }

  // ==========================================================================
  // 3. QUẢN LÝ LĨNH VỰC (TỐI ĐA 6 LĨNH VỰC CÙNG LÚC)
  // ==========================================================================
  function spawnDomain(state, opts) {
    if (!state) return null;
    if (!Array.isArray(state.skillDomains)) state.skillDomains = [];
    if (state.skillDomains.length >= MAX_ACTIVE_DOMAINS) {
      state.skillDomains.shift();
    }
    const dom = {
      kind: opts.kind || 'fire_sea',
      x: opts.x,
      y: opts.y,
      r: opts.r || 190,
      life: opts.dur || 6.0,
      maxLife: opts.dur || 6.0,
      tickCd: 0.1,
      dmg: Math.max(4, Math.round(opts.dmg || 20)),
      ownerUid: opts.ownerUid || 'player',
      zoneId: state.zoneId
    };
    state.skillDomains.push(dom);
    return dom;
  }

  function getAlliesInRadius(state, cx, cy, radius) {
    const out = [];
    if (state && state.player && Math.hypot(state.player.x - cx, state.player.y - cy) <= radius) {
      out.push(state.player);
    }
    const pets = (state && state.pets) || [];
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0) continue;
      if (state.mounted && state.activePet && pt.uid === state.activePet.uid) {
        if (Math.hypot(state.player.x - cx, state.player.y - cy) <= radius) out.push(pt);
      } else if (Math.hypot(pt.x - cx, pt.y - cy) <= radius) {
        out.push(pt);
      }
    }
    return out;
  }

  function getEnemiesInRadius(state, cx, cy, radius) {
    const out = [];
    const ents = (state && state.entities) || [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || e.sleeping || e.hackable) continue;
      if (Math.hypot(e.x - cx, e.y - cy) <= radius) out.push(e);
    }
    return out;
  }

  function getEnemiesOnLine(state, x1, y1, ang, length, halfWidth) {
    const out = [];
    const x2 = x1 + Math.cos(ang) * length;
    const y2 = y1 + Math.sin(ang) * length;
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy || 1;
    const ents = (state && state.entities) || [];
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e || e.dead || e.sleeping || e.hackable) continue;
      const u = Math.max(0, Math.min(1, ((e.x - x1) * vx + (e.y - y1) * vy) / len2));
      const d = Math.hypot(e.x - (x1 + u * vx), e.y - (y1 + u * vy));
      if (d <= halfWidth) out.push(e);
    }
    return out;
  }

  function pushBeamVfx(state, x1, y1, ang, len, color, width) {
    if (!state) return;
    if (!Array.isArray(state.v222Beams)) state.v222Beams = [];
    state.v222Beams.push({
      x1, y1,
      x2: x1 + Math.cos(ang) * len,
      y2: y1 + Math.sin(ang) * len,
      color: color || '#2ae8ff',
      width: width || 12,
      life: 0.34,
      maxLife: 0.34
    });
  }

  // ==========================================================================
  // 4. THỰC THI KỸ NĂNG ĐẶC BIỆT THEO LOÀI
  // ==========================================================================
  function executeSpeciesSkill(state, pet, sp, aim, api, opts) {
    if (!state || !pet || !sp) return false;
    if (pet.sleeping || pet.hackable || pet.isSleeping) return false;
    const def = SKILL_DEFS[sp.id];
    if (!def) return false;
    opts = opts || {};

    const cx = opts.isMounted ? state.player.x : pet.x;
    const cy = opts.isMounted ? state.player.y : pet.y;
    const baseAtk = Math.max(10, pet.atk || sp.atk || 20);
    const id = sp.id;
    const fx = state.fx || (state.fx = []);
    const ownerUid = pet.uid || 'player';

    if (id === 'unicorn') {
      const allies = getAlliesInRadius(state, cx, cy, 280);
      allies.forEach(a => {
        healActor(a, 0.14, api);
        clearDotBadStatuses(a, ['poison', 'burn']);
      });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 280, color: '#fff4a3', life: 0.55, maxLife: 0.55 });
      if (api && api.toast && opts.isMounted) api.toast(`✨ ${pet.name}: Quang Vòng Hồi Phục (+14% HP & giải Độc/Cháy)!`, 'good');
      return true;
    }

    if (id === 'phoenix') {
      const allies = getAlliesInRadius(state, cx, cy, 250);
      allies.forEach(a => {
        const b = ensureBuffs(a);
        b.hot = { ratePct: 0.02, t: 5.0, acc: 0 };
        if (api && api.floater) api.floater(a.x, a.y - 40, '🔥 Tái Sinh +10%', '#ff9a36');
      });
      spawnDomain(state, { kind: 'fire_sea', x: cx, y: cy, r: 190, dur: 6.0, dmg: baseAtk * 0.42, ownerUid });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 250, color: '#ff7a2e', life: 0.55, maxLife: 0.55 });
      if (api && api.toast && opts.isMounted) api.toast(`🔥 ${pet.name}: Lửa Tái Sinh!`, 'good');
      return true;
    }

    if (id === 'trex') {
      getAlliesInRadius(state, cx, cy, 320).forEach(a => {
        addBuff(a, 'atkBuff', 0.25, 10.0);
        if (api && api.floater) api.floater(a.x, a.y - 40, '⚔ +25% ATK', '#ff9a36');
      });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 320, color: '#ff9a36', life: 0.6, maxLife: 0.6 });
      if (api && api.toast && opts.isMounted) api.toast(`🦖 ${pet.name}: Tiếng Gầm Bá Chủ (+25% ATK 10s)!`, 'good');
      if (api && api.playRoar) api.playRoar(3);
      return true;
    }

    if (id === 'giganotosaurus') {
      getAlliesInRadius(state, cx, cy, 300).forEach(a => {
        addBuff(a, 'atkBuff', 0.35, 8.0);
        addBuff(a, 'atkSpdBuff', 0.15, 8.0);
        if (api && api.floater) api.floater(a.x, a.y - 42, '💢 +35% ATK +15% Tốc', '#ff4757');
      });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 300, color: '#ff4757', life: 0.65, maxLife: 0.65 });
      if (api && api.toast && opts.isMounted) api.toast(`💢 ${pet.name}: Gầm Cuồng Nộ (+35% ATK, +15% Tốc đánh)!`, 'good');
      if (api && api.playRoar) api.playRoar(4);
      return true;
    }

    if (id === 'mammoth') {
      getAlliesInRadius(state, cx, cy, 300).forEach(a => {
        addBuff(a, 'drBuff', 0.25, 10.0);
        if (api && api.floater) api.floater(a.x, a.y - 40, '🛡 -25% ST Nhận', '#7cd8ff');
      });
      getEnemiesInRadius(state, cx, cy, 300).forEach(e => {
        addBuff(e, 'atkDebuff', 0.20, 8.0);
        if (api && api.floater) api.floater(e.x, e.y - 40, '📉 -20% ATK', '#7cd8ff');
      });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 300, color: '#7cd8ff', life: 0.55, maxLife: 0.55 });
      if (api && api.toast && opts.isMounted) api.toast(`🛡️ ${pet.name}: Rống Hộ Vệ (-25% ST nhận, địch -20% ATK)!`, 'good');
      return true;
    }

    if (id === 'aether_trike') {
      getAlliesInRadius(state, cx, cy, 300).forEach(a => {
        addBuff(a, 'drBuff', 0.30, 9.0);
        applySkillShield(a, (a.maxHp || 150) * 0.15, 9.0, false);
        if (api && api.floater) api.floater(a.x, a.y - 42, '💠 Khiên 15% + -30% ST', '#2ae8ff');
      });
      fx.push({ kind: 'roar', x: cx, y: cy, r: 300, color: '#2ae8ff', life: 0.6, maxLife: 0.6 });
      if (api && api.toast && opts.isMounted) api.toast(`💠 ${pet.name}: Trường Lực Aether!`, 'good');
      return true;
    }

    if (id === 'rock_drake') {
      const b = ensureBuffs(pet);
      b.stealthTimer = 6.0;
      b.ambushMult = 2.2;
      b.ambushTimer = 8.0;
      b.ambushPoison = 0;
      if (opts.isMounted && state.player) {
        const pb = ensureBuffs(state.player);
        pb.stealthTimer = 6.0;
        pb.ambushMult = 2.2;
        pb.ambushTimer = 8.0;
      }
      if (api && api.dropAggroOn) api.dropAggroOn(pet, opts.isMounted ? state.player : null);
      if (api && api.floater) api.floater(cx, cy - 42, '👁️ Tàng Hình 6s (x2.2)', '#6ff7ff');
      if (api && api.toast && opts.isMounted) api.toast(`👁️ ${pet.name}: Ngụy Trang Quang Học (đòn kế 2.2x)!`, 'good');
      return true;
    }

    if (id === 'swamp_spider') {
      const b = ensureBuffs(pet);
      b.stealthTimer = 4.0;
      b.ambushMult = 1.7;
      b.ambushTimer = 6.0;
      b.ambushPoison = 3;
      if (opts.isMounted && state.player) {
        const pb = ensureBuffs(state.player);
        pb.stealthTimer = 4.0;
        pb.ambushMult = 1.7;
        pb.ambushTimer = 6.0;
        pb.ambushPoison = 3;
      }
      if (api && api.dropAggroOn) api.dropAggroOn(pet, opts.isMounted ? state.player : null);
      if (api && api.floater) api.floater(cx, cy - 42, '🕷️ Ẩn Thân (x1.7 Độc)', '#9eff57');
      if (api && api.toast && opts.isMounted) api.toast(`🕷️ ${pet.name}: Ẩn Thân Độc Ảnh (đòn kế 1.7x + Độc nặng)!`, 'good');
      return true;
    }

    if (id === 'chrono_raptor' || id === 'griffin') {
      const maxDash = id === 'chrono_raptor' ? 240 : 270;
      const dur = id === 'chrono_raptor' ? 0.30 : 0.34;
      let dashAng = aim;
      let totalDist = maxDash;
      if (opts.target && !opts.target.dead) {
        const dx = opts.target.x - cx;
        const dy = opts.target.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0) {
          dashAng = Math.atan2(dy, dx);
          totalDist = Math.min(maxDash, Math.max(40, dist - 28));
        }
      }
      pet._v222Dash = {
        ang: dashAng,
        spd: totalDist / dur,
        rem: dur,
        dur,
        isMounted: !!opts.isMounted,
        hitR: id === 'chrono_raptor' ? 95 : 135,
        dmg: baseAtk * (id === 'chrono_raptor' ? 1.65 : 1.7),
        color: def.color,
        ownerUid,
        afterAcc: 0,
        flying: pet.habitat === 'air',
        canClimb: !!(KNG.canSpeciesClimb && KNG.canSpeciesClimb(sp))
      };
      if (api && api.toast && opts.isMounted) api.toast(`${def.icon} ${pet.name}: ${def.name}!`, 'good');
      return true;
    }

    if (id === 'aether_rex' || id === 'mecha_spino' || id === 'recon_drone') {
      const len = id === 'aether_rex' ? 390 : id === 'mecha_spino' ? 370 : 300;
      const mult = id === 'aether_rex' ? 2.4 : id === 'mecha_spino' ? 2.1 : 1.2;
      const hits = getEnemiesOnLine(state, cx, cy - 10, aim, len, 32);
      pushBeamVfx(state, cx, cy - 10, aim, len, def.color, id === 'recon_drone' ? 8 : 16);
      hits.forEach(e => {
        if (api && api.damageEntity) {
          api.damageEntity(e, baseAtk * mult, { attackerId: ownerUid, elem: 'lightning', color: def.color, armorPierce: id === 'aether_rex' });
        }
        if (id === 'aether_rex') addBuff(e, 'armorShred', 0.20, 6.0);
        if (id === 'mecha_spino') {
          if (api && api.applyStatus) api.applyStatus(e, 'shock', 1, ownerUid);
          e.slowTimer = Math.max(e.slowTimer || 0, 4.0);
        }
        if (id === 'recon_drone') {
          addBuff(e, 'marked', 0.15, 8.0);
          if (api && api.floater) api.floater(e.x, e.y - 46, '🎯 +15% ST Nhận', '#ff5e7e');
        }
      });
      if (api && api.toast && opts.isMounted) api.toast(`${def.icon} ${pet.name}: ${def.name}!`, 'good');
      return true;
    }

    if (id === 'stego') {
      addBuff(pet, 'drBuff', 0.45, 8.0);
      addBuff(pet, 'thorns', 0.25, 8.0);
      if (opts.isMounted && state.player) {
        addBuff(state.player, 'drBuff', 0.45, 8.0);
        addBuff(state.player, 'thorns', 0.25, 8.0);
      }
      fx.push({ kind: 'roar', x: cx, y: cy, r: 95, color: '#95e06c', life: 0.45, maxLife: 0.45 });
      if (api && api.floater) api.floater(cx, cy - 42, '🛡 -45% ST & Phản 25%', '#95e06c');
      if (api && api.toast && opts.isMounted) api.toast(`🦕 ${pet.name}: Giáp Gai Phản Chấn (8s)!`, 'good');
      return true;
    }

    if (id === 'giant_turtle') {
      const sh = Math.round((pet.maxHp || 200) * 0.35);
      applySkillShield(pet, sh, 8.0, false);
      if (opts.isMounted && state.player) applySkillShield(state.player, sh, 8.0, false);
      fx.push({ kind: 'roar', x: cx, y: cy, r: 90, color: '#6ec6ff', life: 0.45, maxLife: 0.45 });
      if (api && api.floater) api.floater(cx, cy - 42, `🐢 Khiên +${sh}`, '#6ec6ff');
      if (api && api.toast && opts.isMounted) api.toast(`🐢 ${pet.name}: Mai Đá Bất Hoại (+${sh} khiên)!`, 'good');
      return true;
    }

    if (id === 'mecha_stego') {
      const sh = Math.round((pet.maxHp || 250) * 0.40);
      applySkillShield(pet, sh, 8.0, true);
      addBuff(pet, 'stunImmune', 1, 8.0);
      if (opts.isMounted && state.player) {
        applySkillShield(state.player, sh, 8.0, true);
        addBuff(state.player, 'stunImmune', 1, 8.0);
      }
      fx.push({ kind: 'roar', x: cx, y: cy, r: 105, color: '#2ae8ff', life: 0.45, maxLife: 0.45 });
      if (api && api.floater) api.floater(cx, cy - 42, `🛡 Khiên Lục Giác +${sh}`, '#2ae8ff');
      if (api && api.toast && opts.isMounted) api.toast(`🛡️ ${pet.name}: Khiên Lục Giác Aether (miễn choáng 8s)!`, 'good');
      return true;
    }

    if (id === 'pachy' || id === 'ankylosaurus' || id === 'tusoteuthis' || id === 'electric_ray') {
      const r = def.range || 180;
      const foes = getEnemiesInRadius(state, cx, cy, r);
      const stunDur = id === 'pachy' ? 1.3 : id === 'ankylosaurus' ? 1.3 : id === 'electric_ray' ? 1.4 : 1.5;
      foes.forEach(e => {
        if (api && api.damageEntity) {
          api.damageEntity(e, baseAtk * (id === 'tusoteuthis' ? 1.8 : 1.55), { attackerId: ownerUid, color: def.color });
        }
        const stunned = applyStun(e, stunDur, state);
        if (stunned && api && api.floater) api.floater(e.x, e.y - 46, `💫 CHOÁNG ${e.isBoss ? (stunDur * 0.5).toFixed(1) : stunDur}s`, '#ffe169');
        if (id === 'ankylosaurus') addBuff(e, 'armorShred', 0.25, 6.0);
        if (id === 'electric_ray' && api && api.applyStatus) api.applyStatus(e, 'shock', 1, ownerUid);
      });
      if (id === 'tusoteuthis' && foes.length > 0) healActor(pet, 0.15, api);
      if (id === 'electric_ray') {
        spawnDomain(state, { kind: 'electric_field', x: cx, y: cy, r: 190, dur: 5.0, dmg: baseAtk * 0.45, ownerUid });
      }
      fx.push({ kind: 'roar', x: cx, y: cy, r, color: def.color, life: 0.45, maxLife: 0.45 });
      if (api && api.toast && opts.isMounted) api.toast(`${def.icon} ${pet.name}: ${def.name}!`, 'good');
      return true;
    }

    if (id === 'ice_wyvern') {
      const fxX = cx + Math.cos(aim) * 110;
      const fxY = cy + Math.sin(aim) * 110;
      getEnemiesInRadius(state, fxX, fxY, 200).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.5, { attackerId: ownerUid, elem: 'ice', color: '#7be8ff' });
        e.slowTimer = Math.max(e.slowTimer || 0, 5.0);
        applyStun(e, 1.4, state);
      });
      spawnDomain(state, { kind: 'blizzard', x: fxX, y: fxY, r: 200, dur: 6.0, dmg: baseAtk * 0.40, ownerUid });
      if (api && api.toast && opts.isMounted) api.toast(`❄️ ${pet.name}: Bão Tuyết Vĩnh Cửu!`, 'good');
      return true;
    }

    if (id === 'cerberus') {
      getEnemiesInRadius(state, cx, cy, 190).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.6, { attackerId: ownerUid, elem: 'fire', color: '#ff4221' });
        addBuff(e, 'armorShred', 0.15, 6.0);
      });
      spawnDomain(state, { kind: 'hellfire', x: cx, y: cy, r: 190, dur: 6.0, dmg: baseAtk * 0.48, ownerUid });
      if (api && api.toast && opts.isMounted) api.toast(`🔥 ${pet.name}: Lãnh Địa Hỏa Ngục!`, 'good');
      return true;
    }

    if (id === 'crystal_drake') {
      const fxX = cx + Math.cos(aim) * 110;
      const fxY = cy + Math.sin(aim) * 110;
      getEnemiesInRadius(state, fxX, fxY, 210).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.6, { attackerId: ownerUid, elem: 'ice', bleed: true, color: '#38bdf8' });
        if (api && api.applyStatus) api.applyStatus(e, 'bleed', 2, ownerUid);
      });
      addBuff(pet, 'dr', 0.35, 6.0);
      addBuff(pet, 'shield', Math.round((pet.maxHp || 1000) * 0.14), 6.0);
      fx.push({ kind: 'roar', x: fxX, y: fxY, r: 210, color: '#38bdf8', life: 0.45, maxLife: 0.45 });
      if (api && api.toast && opts.isMounted) api.toast(`💠 ${pet.name}: Gai Tinh Thể & Giáp Pha Lê!`, 'good');
      return true;
    }

    if (id === 'magma_wyvern') {
      const fxX = cx + Math.cos(aim) * 125;
      const fxY = cy + Math.sin(aim) * 125;
      getEnemiesInRadius(state, fxX, fxY, 205).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.85, { attackerId: ownerUid, elem: 'fire', color: '#ff6b1a' });
        if (api && api.applyStatus) api.applyStatus(e, 'burn', 3, ownerUid);
      });
      spawnDomain(state, { kind: 'hellfire', x: fxX, y: fxY, r: 205, dur: 6.0, dmg: baseAtk * 0.52, ownerUid });
      fx.push({ kind: 'roar', x: fxX, y: fxY, r: 205, color: '#ea580c', life: 0.45, maxLife: 0.45 });
      if (api && api.toast && opts.isMounted) api.toast(`🌋 ${pet.name}: Luồng Lửa Hỏa Nham!`, 'good');
      return true;
    }

    if (id === 'glacier_wyvern') {
      const fxX = cx + Math.cos(aim) * 120;
      const fxY = cy + Math.sin(aim) * 120;
      getEnemiesInRadius(state, fxX, fxY, 210).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.65, { attackerId: ownerUid, elem: 'ice', color: '#7dd3fc' });
        e.slowTimer = Math.max(e.slowTimer || 0, 5.5);
        applyStun(e, 1.5, state);
      });
      spawnDomain(state, { kind: 'blizzard', x: fxX, y: fxY, r: 210, dur: 6.0, dmg: baseAtk * 0.44, ownerUid });
      fx.push({ kind: 'roar', x: fxX, y: fxY, r: 210, color: '#38bdf8', life: 0.45, maxLife: 0.45 });
      if (api && api.toast && opts.isMounted) api.toast(`❄️ ${pet.name}: Bão Băng Hà!`, 'good');
      return true;
    }

    if (id === 'mecha_megalodon') {
      getEnemiesInRadius(state, cx, cy, 190).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.6, { attackerId: ownerUid, elem: 'lightning', color: '#3cf2ff' });
      });
      spawnDomain(state, { kind: 'electric_field', x: cx, y: cy, r: 190, dur: 5.0, dmg: baseAtk * 0.48, ownerUid });
      if (api && api.toast && opts.isMounted) api.toast(`⚡ ${pet.name}: Bão Điện Đại Dương!`, 'good');
      return true;
    }

    if (id === 'dilo' || id === 'emperor_scorp' || id === 'fire_drake' || id === 'lava_beetle') {
      const status = (id === 'dilo' || id === 'emperor_scorp') ? 'poison' : 'burn';
      const stacks = id === 'emperor_scorp' ? 3 : 2;
      const r = id === 'fire_drake' ? 220 : 185;
      const tx = (id === 'dilo' || id === 'fire_drake') ? cx + Math.cos(aim) * 95 : cx;
      const ty = (id === 'dilo' || id === 'fire_drake') ? cy + Math.sin(aim) * 95 : cy;
      getEnemiesInRadius(state, tx, ty, r).forEach(e => {
        if (api && api.damageEntity) api.damageEntity(e, baseAtk * 1.45, { attackerId: ownerUid, elem: status === 'poison' ? 'poison' : 'fire', color: def.color });
        if (api && api.applyStatus) api.applyStatus(e, status, stacks, ownerUid);
        if (id === 'dilo') e.slowTimer = Math.max(e.slowTimer || 0, 3.5);
      });
      fx.push({ kind: 'roar', x: tx, y: ty, r, color: def.color, life: 0.4, maxLife: 0.4 });
      if (api && api.toast && opts.isMounted) api.toast(`${def.icon} ${pet.name}: ${def.name}!`, 'good');
      return true;
    }

    return false;
  }

  function tryCastMountedSkill(state, pet, sp, aim, api) {
    if (!state || !pet || !sp) return false;
    if (pet.sleeping || pet.hackable || pet.isSleeping) return false;
    const def = SKILL_DEFS[sp.id];
    if (!def) return false;
    const now = (state && state.time) || 0;
    if ((pet.specialCd || 0) > 0 || (pet._crossSkillLockUntil || 0) > now) {
      const rem = Math.max(pet.specialCd || 0, (pet._crossSkillLockUntil || 0) - now);
      if (api && api.toast) api.toast(`⏳ ${def.name} đang hồi (${Math.max(0.1, rem).toFixed(1)}s)!`, 'info');
      return true;
    }
    const cost = def.staCost || 22;
    if ((pet.sta || 0) < cost) {
      if (api && api.toast) api.toast(`⚡ ${pet.name} không đủ Thể lực (${Math.round(pet.sta || 0)}/${cost})!`, 'bad');
      return true;
    }
    pet.sta = Math.max(0, (pet.sta || 0) - cost);
    pet.specialCd = Math.max(def.cd, 3.0);
    pet.specialMaxCd = def.cd;
    pet.v222SkillCd = def.cd;
    pet._crossSkillLockUntil = now + 3.0;
    return executeSpeciesSkill(state, pet, sp, aim, api, { isMounted: true });
  }

  function tryCastAiSkill(state, pet, sp, target, api) {
    if (!state || !pet || !sp) return false;
    if (pet.sleeping || pet.hackable || pet.isSleeping) return false;
    const def = SKILL_DEFS[sp.id];
    if (!def) return false;
    const now = (state && state.time) || 0;
    if ((pet.v222SkillCd || 0) > 0 || (state._v222AiGlobalCd || 0) > 0 || (pet._crossSkillLockUntil || 0) > now) return false;

    const isHealer = (def.category === 'heal');
    if (isHealer) {
      const allies = getAlliesInRadius(state, pet.x, pet.y, def.range || 260);
      const injured = allies.some(a => (a.hp / Math.max(1, a.maxHp || 100)) < 0.80);
      if (!injured) return false;
    } else {
      if (!target || target.dead || target.sleeping || target.hackable) return false;
      const dist = Math.hypot(target.x - pet.x, target.y - pet.y);
      if (dist > (def.range || 280)) return false;
    }

    const aim = target ? Math.atan2(target.y - pet.y, target.x - pet.x) : 0;
    pet.v222SkillCd = def.aiCd || (def.cd + 1.5);
    pet.specialCd = Math.max(pet.specialCd || 0, 3.0);
    pet._crossSkillLockUntil = now + 3.0;
    state._v222AiGlobalCd = AI_GLOBAL_SKILL_CD;
    return executeSpeciesSkill(state, pet, sp, aim, api, { isMounted: false, target });
  }

  // ==========================================================================
  // 5. BUFF CÙNG LOÀI & BUFF BẦY ĐÀN (TÍNH MỖI 0.4s ĐỂ GIỮ 60FPS)
  // ==========================================================================
  function updatePackAndFormationBuffs(state) {
    const pets = (state && state.pets) || [];
    const active = [];
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt || pt.zoneId !== state.zoneId || pt.hp <= 0) continue;
      pt._packAtkBonus = 0;
      pt._packDrBonus = 0;
      pt._isPackAlpha = false;
      pt._armorFormDr = 0;
      pt._knockbackImmune = false;
      active.push(pt);
    }

    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      const cid = a.creatureId;
      const isPack = PACK_HUNTERS.has(cid);
      const isArmor = ARMOR_FORMATION.has(cid);
      if (!isPack && !isArmor) continue;

      const rad = isPack ? 320 : 300;
      let count = 1;
      let maxLv = a.lv || 1;
      for (let j = 0; j < active.length; j++) {
        if (i === j) continue;
        const b = active[j];
        if (b.creatureId !== cid) continue;
        if (Math.hypot(b.x - a.x, b.y - a.y) <= rad) {
          count++;
          if ((b.lv || 1) > maxLv) maxLv = b.lv || 1;
        }
      }
      if (count < 2) continue;
      if (isPack) {
        const stacks = Math.min(5, count);
        a._packAtkBonus = Math.min(0.40, stacks * 0.08);
        a._packDrBonus = Math.min(0.25, stacks * 0.05);
        if ((a.lv || 1) >= maxLv) a._isPackAlpha = true;
      }
      if (isArmor) {
        a._armorFormDr = 0.20;
        a._knockbackImmune = true;
      }
    }
  }

  function tickActorBuffs(actor, dt, api) {
    if (!actor || !actor._v222) return;
    const b = actor._v222;
    ['atkBuff', 'atkSpdBuff', 'drBuff', 'thorns', 'stunImmune', 'armorShred', 'marked', 'atkDebuff'].forEach(k => {
      if (b[k]) {
        b[k].t -= dt;
        if (b[k].t <= 0) delete b[k];
      }
    });
    if (b.stealthTimer > 0) b.stealthTimer = Math.max(0, b.stealthTimer - dt);
    if (b.ambushTimer > 0) {
      b.ambushTimer = Math.max(0, b.ambushTimer - dt);
      if (b.ambushTimer <= 0) { b.ambushMult = 0; b.ambushPoison = 0; }
    }
    if (b.shieldTimer > 0) {
      b.shieldTimer = Math.max(0, b.shieldTimer - dt);
      if (b.shieldTimer <= 0) b.shield = 0;
    }
    if (b.hexShieldTimer > 0) b.hexShieldTimer = Math.max(0, b.hexShieldTimer - dt);
    if (b.hot) {
      b.hot.t -= dt;
      b.hot.acc += dt;
      if (b.hot.acc >= 1.0) {
        b.hot.acc = 0;
        healActor(actor, b.hot.ratePct || 0.02, api);
      }
      if (b.hot.t <= 0) delete b.hot;
    }
  }

  function tick(dt, state, api) {
    if (!state) return;
    if (state._v222AiGlobalCd > 0) state._v222AiGlobalCd = Math.max(0, state._v222AiGlobalCd - dt);

    // 1. Buff/Shield/Stealth/HoT trên người chơi, thú & quái
    if (state.player) tickActorBuffs(state.player, dt, api);
    const pets = state.pets || [];
    for (let i = 0; i < pets.length; i++) {
      const pt = pets[i];
      if (!pt) continue;
      if (pt.v222SkillCd > 0) pt.v222SkillCd = Math.max(0, pt.v222SkillCd - dt);
      if (pt.zoneId === state.zoneId) {
        tickActorBuffs(pt, dt, api);
        if (pt._v222Dash) {
          const d = pt._v222Dash;
          if (pt.dead || pt.hp <= 0 || pt.sleeping || pt.hackable || pt.isSleeping) {
            pt._v222Dash = null;
          } else {
            const stepDt = Math.min(dt, d.rem);
            d.rem -= stepDt;
            const curX = (d.isMounted && state.player) ? state.player.x : pt.x;
            const curY = (d.isMounted && state.player) ? state.player.y : pt.y;
            const stepDx = Math.cos(d.ang) * d.spd * stepDt;
            const stepDy = Math.sin(d.ang) * d.spd * stepDt;
            const desiredMoved = Math.hypot(stepDx, stepDy);
            const zone = KNG.ZONES && KNG.ZONES[state.zoneId];
            let nextX = curX + stepDx;
            let nextY = curY + stepDy;
            if (zone && api && typeof api.moveWithSlide === 'function') {
              const mv = api.moveWithSlide(zone, curX, curY, stepDx, stepDy, { flying: d.flying, canClimb: d.canClimb, radius: 14 });
              nextX = mv.x; nextY = mv.y;
            }
            const actualMoved = Math.hypot(nextX - curX, nextY - curY);
            d.afterAcc += stepDt;
            if (d.afterAcc >= 0.06) {
              d.afterAcc = 0;
              if (!Array.isArray(state.afterimages)) state.afterimages = [];
              state.afterimages.push({ x: curX, y: curY, life: 0.28, maxLife: 0.28, color: d.color });
            }
            pt.x = nextX; pt.y = nextY;
            if (d.isMounted && state.player) {
              state.player.x = nextX; state.player.y = nextY;
            }
            const blocked = desiredMoved > 1 && actualMoved < desiredMoved * 0.25;
            if (blocked || d.rem <= 0) {
              getEnemiesInRadius(state, nextX, nextY, d.hitR).forEach(e => {
                if (api && api.damageEntity) {
                  api.damageEntity(e, d.dmg, { attackerId: d.ownerUid, color: d.color, crit: false });
                }
              });
              if (!Array.isArray(state.fx)) state.fx = [];
              state.fx.push({ kind: 'roar', x: nextX, y: nextY, r: d.hitR, color: d.color, life: 0.4, maxLife: 0.4 });
              pt._v222Dash = null;
            }
          }
        }
      }
    }
    const ents = state.entities || [];
    for (let i = 0; i < ents.length; i++) {
      if (ents[i] && !ents[i].dead && ents[i]._v222) tickActorBuffs(ents[i], dt, api);
    }

    // 2. Buff Bầy Đàn & Giáp Trụ (mỗi 0.4s)
    state._v222PackCd = (state._v222PackCd || 0) - dt;
    if (state._v222PackCd <= 0) {
      state._v222PackCd = PACK_TICK_INTERVAL;
      updatePackAndFormationBuffs(state);
    }

    // 3. Lĩnh Vực (skillDomains)
    const doms = state.skillDomains || [];
    for (let i = doms.length - 1; i >= 0; i--) {
      const d = doms[i];
      d.life -= dt;
      d.tickCd -= dt;
      if (d.zoneId === state.zoneId && d.tickCd <= 0) {
        d.tickCd = 0.5;
        const foes = getEnemiesInRadius(state, d.x, d.y, d.r);
        for (let j = 0; j < foes.length; j++) {
          const e = foes[j];
          const elem = d.kind === 'blizzard' ? 'ice' : d.kind === 'electric_field' ? 'lightning' : 'fire';
          if (api && api.damageEntity) {
            api.damageEntity(e, d.dmg, { attackerId: d.ownerUid, elem, color: (DOMAIN_STYLES[d.kind] || {}).edge, isDot: true });
          }
          if (d.kind === 'fire_sea' && api && api.applyStatus) api.applyStatus(e, 'burn', 1, d.ownerUid);
          if (d.kind === 'blizzard') e.slowTimer = Math.max(e.slowTimer || 0, 1.5);
          if (d.kind === 'hellfire') addBuff(e, 'armorShred', 0.15, 2.0);
          if (d.kind === 'electric_field' && api && api.applyStatus) api.applyStatus(e, 'shock', 1, d.ownerUid);
        }
      }
      if (d.life <= 0) doms.splice(i, 1);
    }

    // 4. Tia năng lượng (v222Beams)
    const beams = state.v222Beams || [];
    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].life -= dt;
      if (beams[i].life <= 0) beams.splice(i, 1);
    }
  }

  // ==========================================================================
  // 6. KẾT XUẤT LĨNH VỰC, TIA NĂNG LƯỢNG & KHIÊN LỤC GIÁC (0% shadowBlur)
  // ==========================================================================
  function renderDomains(ctx, state, t) {
    if (!ctx || !state || !Array.isArray(state.skillDomains) || !state.skillDomains.length) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < state.skillDomains.length; i++) {
      const d = state.skillDomains[i];
      if (!d || d.zoneId !== state.zoneId) continue;
      const spr = getCachedDomainSprite(d.kind);
      const fade = Math.min(1, d.life / 0.8);
      const pulse = 1 + Math.sin((t || 0) * 5 + i) * 0.03;
      const dw = Math.round(d.r * 2.15 * pulse);
      const dh = Math.round(d.r * 1.38 * pulse);
      ctx.globalAlpha = fade * 0.9;
      if (spr) {
        ctx.drawImage(spr, Math.round(d.x - dw / 2), Math.round(d.y - dh / 2), dw, dh);
      }
    }
    ctx.restore();
  }

  function renderBeamsAndOverlays(ctx, state) {
    if (!ctx || !state) return;
    const beams = state.v222Beams;
    if (Array.isArray(beams) && beams.length) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.lineCap = 'square';
      for (let i = 0; i < beams.length; i++) {
        const bm = beams[i];
        const k = Math.max(0, bm.life / bm.maxLife);
        ctx.globalAlpha = k * 0.45;
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = bm.width * 1.8 * k;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();

        ctx.globalAlpha = k * 0.95;
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = bm.width * k;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, bm.width * 0.35 * k);
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function renderPetSkillOverlays(ctx, pet, x, y, t) {
    if (!ctx || !pet) return;
    const b = pet._v222;
    if (pet._isPackAlpha) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.strokeStyle = '#ffd35c';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 26 + Math.sin((t || 0) * 4) * 2, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (b && (b.hexShieldTimer > 0 || (b.shield > 0 && b.shieldTimer > 0))) {
      const spr = getCachedHexShield(b.hexShieldTimer > 0 ? '#2ae8ff' : '#6ec6ff');
      if (spr) {
        const s = 72 + Math.round(Math.sin((t || 0) * 6) * 3);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(spr, Math.round(x - s / 2), Math.round(y - s * 0.72), s, s);
        ctx.restore();
      }
    }
  }

  function getSkillInfo(creatureId) {
    const def = SKILL_DEFS[creatureId] || null;
    const isPack = PACK_HUNTERS.has(creatureId);
    const isArmor = ARMOR_FORMATION.has(creatureId);
    if (!def && !isPack && !isArmor) return null;
    return {
      skill: def,
      packHunter: isPack,
      armorFormation: isArmor,
      passiveText: isPack
        ? 'Bầy Đàn Săn Mồi: ≥2 con cùng loài (320px) +8% ATK / +5% giảm ST mỗi con (tối đa +40% / +25%), con cao nhất làm Thủ Lĩnh.'
        : isArmor
          ? 'Đội Hình Giáp Trụ: ≥2 con cùng loài (300px) +20% giảm ST & kháng đẩy lùi.'
          : ''
    };
  }

  KNG.ArkCreatureSkillsV222 = {
    version: VERSION,
    _installed: true,
    MAX_DEPLOYED_PETS,
    SKILL_DEFS,
    PACK_HUNTERS,
    ARMOR_FORMATION,
    getSkillInfo,
    tryCastMountedSkill,
    tryCastAiSkill,
    tick,
    renderDomains,
    renderBeamsAndOverlays,
    renderPetSkillOverlays,
    getActorAtkMult,
    getActorAtkSpeedMult,
    getActorDrMult,
    absorbWithSkillShield,
    isStealthed,
    getEnemyDamageTakenMult,
    getEnemyAtkMult,
    handleThornsReflect,
    applyStun,
    consumeAmbushForSkill
  };
})(typeof window !== 'undefined' ? window : globalThis);
