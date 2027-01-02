// Darbas be interneto: visi failai talpinami planšetėje. Pakeitus žaidimą – padidinti VERSION.
const VERSION = 'dm-v1.20.0';
// Balsas laikomas atskirose talpyklose ir siunčiamas iš naujo tik pasikeitęs paketas. Žymes (dm-…-xxxxxxxx) pats įrašo tools\deploy.ps1.
const PACKS = {
  'dm-audio-b6fe0f6c': ['audio/index.json', 'audio/pack.bin', 'audio/extra.json', 'audio/extra.bin'],     // 70 MB
  'dm-more-8b25e071': ['audio/more.json', 'audio/more.bin'],                                             // frazės nuo 1.17.0
  'dm-music-fc7613d6': ['music/carefree.mp3', 'music/glitter.mp3', 'music/monkeys.mp3', 'music/riley.mp3', 'music/island.mp3', 'music/teddy.mp3', 'music/victoria.mp3', 'music/jingle.mp3'],
};
const CORE = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'data/phrases.json',
  'data/phrases-extra.json', 'data/phrases-more.json', 'data/quiz.json', 'data/jokes.json', 'data/jokes2.json', 'data/english.json',
  'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/audio.js', 'js/opus.js', 'js/music.js', 'js/store.js', 'js/ui.js', 'js/art.js', 'js/data.js', 'js/engine.js', 'js/parent.js',
  'js/games/numbers.js', 'js/games/letters.js', 'js/games/tracing.js', 'js/games/trace-data.js',
  'js/games/reading.js', 'js/games/shapes.js', 'js/games/memory.js', 'js/games/logic.js',
  'js/games/basket.js', 'js/games/bubbles.js', 'js/games/recall.js', 'js/games/maze.js', 'js/games/quiz.js',
  'js/games/daily.js', 'js/games/robot.js', 'js/games/diff.js',
  'js/games/english.js', 'js/games/cars.js', 'js/games/parking.js', 'js/games/parking-data.js',
  'js/jokes.js', 'js/pics.js', 'js/car-art.js',
  'js/mascots.js', 'js/adventure.js', 'js/stories.js', 'js/story-art.js', 'js/draw.js', 'js/duel.js', 'js/duel-more.js', 'js/move.js', 'js/games/dots.js', 'data/stories.json',
  'js/learn.js', 'js/home.js', 'js/home-art.js', 'js/studio.js', 'js/family.js', 'js/parent-kit.js', 'js/games/science.js', 'js/games/nature.js', 'js/games/tunes.js',
  'js/pay.js', 'js/albums.js', 'js/pages-art.js', 'js/pages-more.js', 'js/paints.js', 'js/life-art.js', 'js/travel.js', 'js/habits.js', 'js/games/health.js', 'data/travel.json',
  'js/pet.js', 'js/pet-art.js', 'js/pet-mess.js', 'js/pet-mess2.js', 'js/pet-tricks.js', 'js/pet-trips.js', 'js/town.js', 'js/town-art.js', 'js/circus.js', 'js/prizes.js', 'js/jobs.js', 'js/missions.js', 'js/book.js', 'js/mic.js', 'js/praise.js', 'js/update.js',
  'js/lt-map.js', 'js/games/cities.js', 'js/body-art.js', 'js/games/body.js', 'js/body.js', 'js/encyc-art.js', 'js/encyc.js', 'data/encyclopedia.json',
];

const fresh = u => new Request(u, { cache: 'reload' });        // kad atnaujinant nepatektų seni failai iš naršyklės talpyklos

self.addEventListener('install', e => {
  // Jei nors vieno failo parsiųsti nepavyksta, lieka visa senoji versija; jau parsiųsti balso failai kitą kartą nesiunčiami
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(CORE.map(fresh));
    await Promise.all(Object.entries(PACKS).map(async ([name, files]) => {
      const a = await caches.open(name);
      await Promise.all(files.map(async u => { if (!await a.match(u)) await a.add(fresh(u)); }));
    }));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION && !PACKS[k]).map(k => caches.delete(k))))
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
