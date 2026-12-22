const CACHE_NAME = 'kng-hd-pixel-v30';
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
  './data/models/model_dodo.js',
  './data/models/model_compy.js',
  './data/models/model_dilo.js',
  './data/models/model_pachy.js',
  './data/models/model_parasaur.js',
  './data/models/model_elk.js',
  './data/models/model_raptor.js',
  './data/models/model_deinonychus.js',
  './data/models/model_sabertooth.js',
  './data/models/model_emperor_scorp.js',
  './data/models/model_lava_beetle.js',
  './data/models/model_cave_bear.js',
  './data/models/model_triceratops.js',
  './data/models/model_stego.js',
  './data/models/model_ankylosaurus.js',
  './data/models/model_woolly_rhino.js',
  './data/models/model_mammoth.js',
  './data/models/model_carno.js',
  './data/models/model_allosaurus.js',
  './data/models/model_trex.js',
  './data/models/render_hook_patch.js',
  './js/auth.js',
  './js/render.js',
  './js/taming.js',
  './js/multiplayer.js',
  './js/game.js',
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
      try {
        await cache.addAll(ASSETS);
      } catch (e) {
        await Promise.all(ASSETS.map(url => cache.add(url).catch(() => {})));
      }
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
