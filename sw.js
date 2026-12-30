// Darbas be interneto: visi failai talpinami planšetėje. Pakeitus žaidimą – padidinti VERSION.
const VERSION = 'dm-v1.10.0';
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'data/phrases.json',
  'data/phrases-extra.json', 'data/quiz.json', 'data/jokes.json', 'data/jokes2.json', 'data/english.json',
  'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/audio.js', 'js/music.js', 'js/store.js', 'js/ui.js', 'js/art.js', 'js/data.js', 'js/engine.js', 'js/parent.js',
  'js/games/numbers.js', 'js/games/letters.js', 'js/games/tracing.js', 'js/games/trace-data.js',
  'js/games/reading.js', 'js/games/shapes.js', 'js/games/memory.js', 'js/games/logic.js',
  'js/games/basket.js', 'js/games/bubbles.js', 'js/games/recall.js', 'js/games/maze.js', 'js/games/quiz.js',
  'js/games/daily.js', 'js/games/robot.js', 'js/games/diff.js',
  'js/games/english.js', 'js/games/cars.js', 'js/games/parking.js', 'js/games/parking-data.js',
  'js/jokes.js', 'js/pics.js', 'js/car-art.js',
  'js/mascots.js', 'js/adventure.js', 'js/stories.js', 'js/story-art.js', 'js/draw.js', 'js/duel.js', 'js/move.js', 'js/games/dots.js', 'data/stories.json',
  'js/learn.js', 'js/home.js', 'js/home-art.js', 'js/studio.js', 'js/family.js', 'js/parent-kit.js', 'js/games/science.js', 'js/games/nature.js', 'js/games/tunes.js',
  'js/pay.js', 'js/albums.js', 'js/pages-art.js',
  'js/pet.js', 'js/pet-art.js', 'js/missions.js', 'js/book.js', 'js/mic.js', 'js/praise.js',
];
const OPTIONAL = ['audio/index.json', 'audio/pack.bin', 'audio/extra.json', 'audio/extra.bin'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    // 'reload' – kad atnaujinant nepatektų seni failai iš naršyklės talpyklos
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    await Promise.all(OPTIONAL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
