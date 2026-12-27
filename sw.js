const CACHE_NAME = 'knhd-cache-v2.5.7';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './data/zones.js',
  './data/heroes.js',
  './data/items.js',
  './data/creatures.js',
  './data/models/creature_model_engine.js',
  './data/models/model_aether_rex.js',
  './data/models/model_aether_trike.js',
  './data/models/model_allosaurus.js',
  './data/models/model_ankylosaurus.js',
  './data/models/model_argentavis.js',
  './data/models/model_boss_arachne.js',
  './data/models/model_boss_chronos_prime.js',
  './data/models/model_boss_ignis_rex.js',
  './data/models/model_boss_leviathan.js',
  './data/models/model_boss_wendigo.js',
  './data/models/model_carno.js',
  './data/models/model_cave_bear.js',
  './data/models/model_chrono_raptor.js',
  './data/models/model_coelacanth.js',
  './data/models/model_compy.js',
  './data/models/model_cyber_ptera.js',
  './data/models/model_deinonychus.js',
  './data/models/model_dilo.js',
  './data/models/model_dodo.js',
  './data/models/model_electric_ray.js',
  './data/models/model_elk.js',
  './data/models/model_emperor_scorp.js',
  './data/models/model_fire_drake.js',
  './data/models/model_giant_beaver.js',
  './data/models/model_giant_frog.js',
  './data/models/model_giant_turtle.js',
  './data/models/model_ice_wyvern.js',
  './data/models/model_lava_beetle.js',
  './data/models/model_mammoth.js',
  './data/models/model_mecha_megalodon.js',
  './data/models/model_mecha_spino.js',
  './data/models/model_mecha_stego.js',
  './data/models/model_megalodon.js',
  './data/models/model_pachy.js',
  './data/models/model_parasaur.js',
  './data/models/model_plesiosaur.js',
  './data/models/model_pteranodon.js',
  './data/models/model_quetzal.js',
  './data/models/model_raptor.js',
  './data/models/model_recon_drone.js',
  './data/models/model_sabertooth.js',
  './data/models/model_sarco.js',
  './data/models/model_spinosaurus.js',
  './data/models/model_stego.js',
  './data/models/model_swamp_spider.js',
  './data/models/model_terror_bird.js',
  './data/models/model_trex.js',
  './data/models/model_triceratops.js',
  './data/models/model_tusoteuthis.js',
  './data/models/model_woolly_rhino.js',
  './data/models/render_hook_patch.js',
  './data/models/hero_weapon_engine.js',
  './data/models/model_hero_1.js',
  './data/models/model_hero_2.js',
  './data/models/model_hero_3.js',
  './data/models/model_hero_4.js',
  './data/models/model_armors.js',
  './data/models/model_armors_boss.js',
  './data/models/model_weapons.js',
  './data/models/model_weapons_ranged_boss.js',
  './data/models/hero_render_hook.js',
  './data/models/item_icon_engine.js',
  './data/models/icons_resources_consumables.js',
  './data/models/icons_weapons_armors_ammo.js',
  './data/models/models_camp_buildings.js',
  './data/models/models_camp_buildings_tech.js',
  './data/models/models_camp_buildings_aether.js',
  './data/models/models_env_flora.js',
  './data/models/models_env_nodes_world.js',
  './data/models/ui_world_icons_hook.js',
  './data/models/knhd_unified_patch_v143.js',
  './data/models/knhd_patch_part1_mount_water_tp.js',
  './data/models/knhd_patch_part2_ai_harvest_combat.js',
  './data/models/knhd_patch_part3_ui_touch_stations.js',
  './data/models/knhd_patch_ark_weight_stats.js',
  './data/models/knhd_patch_v145_final.js',
  './data/models/ark_balance_engine.js',
  './data/models/ark_hud_crafting_overhaul.js',
  './data/models/pixelfx_vfx_engine.js',
  './data/models/world_crafting_balance_v18.js',
  './data/models/skill_aim_vfx_sync.js',
  './data/models/frame_pacing_optimizer_v18.js',
  './js/auth.js',
  './js/render.js',
  './js/taming.js',
  './js/multiplayer.js',
  './js/audio.js',
  './js/combat_touch_patch_v141.js',
  './data/models/ark_world_manager_v200.js',
  './data/models/ark_mobile_ui_polish_v206.js',
  './data/models/ark_vi_copy_polish_v208.js',
  './data/models/ark_qol_perf_pack_v210.js',
  './data/models/ark_world_admin_v211.js',
  './data/models/ark_respawn_selector_v212.js',
  './data/models/ark_visual_terrain_v213.js',
  './data/models/ark_survival_expansion_v220.js',
  './data/models/ark_stat_mutation_v222.js',
  './data/models/ark_creature_special_skills_v222.js',
  './data/models/ark_durability_repair_v226.js',
  './data/models/ark_v250_core.js',
  './data/models/ark_item_popover_v250.js',
  './js/game.js',
  './data/models/ark_spawn_ecology_v194.js',
  './data/models/ark_inventory_ux_v194.js',
  './data/models/ark_economy_loot_recipes_v194.js',
  './data/models/ark_camp_buildings_balance_v199.js',
  './data/models/hotfix_v193_perf_dummy_balance.js',
  './data/models/expansion_mythic_sauropods_v188.js',
  './data/models/model_brachiosaurus.js',
  './data/models/model_brontosaurus.js',
  './data/models/model_cerberus.js',
  './data/models/model_diplodocus.js',
  './data/models/model_doedicurus.js',
  './data/models/model_giganotosaurus.js',
  './data/models/model_griffin.js',
  './data/models/model_kirin.js',
  './data/models/model_mosasaurus.js',
  './data/models/model_phoenix.js',
  './data/models/model_roc.js',
  './data/models/model_rock_drake.js',
  './data/models/model_crystal_drake.js',
  './data/models/model_magma_wyvern.js',
  './data/models/model_glacier_wyvern.js',
  './data/models/model_therizinosaurus.js',
  './data/models/model_unicorn.js',
  './data/models/hotfix_v185_render_saddle.js',
  './data/models/hotfix_v185_gameplay_ai.js',
  './data/models/hotfix_v186_terrain_flora_flicker.js',
  './data/models/hotfix_v187_keybind_skill_remap.js',
  './data/models/ark_baby_maturation_v187.js',
  './data/models/ark_stat_speed_overhaul_v188.js',
  './data/models/hotfix_v189_newmodels_saddle_snap.js',
  './data/models/hotfix_v190_all_in_one_ark_fix.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/character_ninja_blue_sprite.png',
  './assets/character_pig_pig.png',
  './assets/character_samurai_blue_sprite.png',
  './assets/character_samurai_green_samurai_green.png',
  './assets/character_Shadow.png',
  './assets/destroyable_crate.png',
  './assets/destroyable_grass.png',
  './assets/destroyable_pot.png',
  './assets/weapon_axe_in_hand.png',
  './assets/weapon_axe_sprite.png',
  './assets/weapon_big_sword_in_hand.png',
  './assets/weapon_big_sword_sprite.png',
  './assets/weapon_bone_in_hand.png',
  './assets/weapon_bone_sprite.png',
  './assets/weapon_book_in_hand.png',
  './assets/weapon_book_sprite.png',
  './assets/weapon_club_in_hand.png',
  './assets/weapon_club_sprite.png',
  './assets/world/TilesetElement.png',
  './assets/world/TilesetFloor.png',
  './assets/world/TilesetFloorDetail.png',
  './assets/world/TilesetHouse.png',
  './assets/world/TilesetNature.png',
  './assets/world/TilesetWallSimple.png',
  './assets/world/TilesetWater.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.allSettled(ASSETS.map(url => cache.add(url)));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Cross-origin (e.g. PeerJS CDN): network-only with silent offline fallback
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).catch(() => new Response('', { status: 503, statusText: 'Offline' }))
    );
    return;
  }

  // Navigation requests (launching PWA icon offline): cache-first with index.html fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(req).then(cached => cached || caches.match('./index.html')).then(found => {
        if (found) return found;
        return fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        }).catch(() => caches.match('./index.html'));
      })
    );
    return;
  }

  // Same-origin static assets: cache-first (ignore ?v= query strings for seamless offline PWA!)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
    })
  );
});














