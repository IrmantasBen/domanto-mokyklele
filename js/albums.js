// Lipdukų albumai: vaikas pats renkasi, kurį albumą pildyti. Lipdukų gaunama už žaidimus, o už žvaigždutes – pakeliais.
// Surinkus visą albumą – dovana; surinkus visus, renkami tie patys, tik blizgantys. Čia pat – ir nuotykių lobiai.
// Frazės: alb:<id> – albumo pavadinimas, alb:* – visa kita.
import * as audio from './audio.js';
import * as store from './store.js';
import { ALBUMS, STICKERS, TREASURES, albumRange } from './data.js';
import { el, button, tap, animate, confetti, overlay } from './ui.js';
import { avatar } from './art.js';
import { mascotSVG } from './mascots.js';
import { payStars } from './pay.js';

export const PACK = { price: 10, size: 3, perDay: 3 };
export const GIFT = 20;                                        // žvaigždučių už pilną albumą
const GEMS = 16;                                               // lobių viename puslapyje

// Lipduko paveikslėlis: emoji, šeimos narys („@id“) arba vedlys („m:id“, „m:id:kepurė“)
export function stickerFace(s) {
  if (s[0] === '@') return avatar(s.slice(1), 'st-pic');
  if (s.startsWith('m:')) { const [, id, hat] = s.split(':'); return el('div', 'st-pic', mascotSVG(id, hat)); }
  return el('span', '', s);
}
export const progress = i => { const st = store.getState(), r = albumRange(i); return { n: r.filter(x => st.stickers.includes(x)).length, shiny: r.filter(x => st.shiny.includes(x)).length, all: r.length }; };
const packsLeft = () => { const p = store.getState().packs; return p?.day === store.today() ? Math.max(0, PACK.perDay - p.n) : PACK.perDay; };
// Pilnas albumas, už kurį dovana dar neatsiimta
export const giftReady = () => ALBUMS.some((_, i) => progress(i).n === progress(i).all && !store.getState().gifts.includes(i));

// ---------- lentyna ----------
export function showAlbums(app) {
  if (!app.enter('album alb-list', 'album', app.hub)) return;
  const st = store.getState(), top = el('div', 'world-top'), grid = el('div', 'alb-shelf');
  const total = st.stickers.length + st.shiny.length;
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '📒 Lipdukų albumai'),
    el('div', 'pill', `📒 <b>${total}</b>`), el('div', 'pill stars', `⭐ <b>${store.purse()}</b>`));
  ALBUMS.forEach((a, i) => {
    const p = progress(i), full = p.n === p.all, gift = full && !st.gifts.includes(i), cur = store.activeAlbum() === i;
    const b = button('alb-cover' + (cur ? ' cur' : '') + (full ? ' full' : '') + (gift ? ' gift' : ''), '', () => { audio.sfx.flip(); if (gift) openGift(app, i); else showAlbum(app, i); });
    b.dataset.i = i; b.style.setProperty('--c', a.color); b.style.animationDelay = i * 0.04 + 's';
    const face = el('div', 'alb-icon'); face.appendChild(stickerFace(a.icon));
    b.append(face, el('b', '', a.name), el('span', 'alb-bar', `<i style="width:${100 * p.n / p.all}%"></i><em>${full && p.shiny ? `✨ ${p.shiny} / ${p.all}` : `${p.n} / ${p.all}`}</em>`));
    if (gift) b.append(el('span', 'alb-badge', '🎁')); else if (full) b.append(el('span', 'alb-badge', p.shiny === p.all ? '💫' : '🏆'));
    if (cur) b.append(el('span', 'alb-cur', 'Renku'));
    grid.appendChild(b);
  });
  const gems = button('alb-cover gems', '', () => { audio.sfx.flip(); showGems(app); });
  gems.style.setProperty('--c', '#12B5C4');
  gems.append(el('div', 'alb-icon', '<span>💎</span>'), el('b', '', 'Nuotykių lobiai'), el('span', 'alb-bar', `<i style="width:${100 * st.treasures.length / TREASURES.length}%"></i><em>${st.treasures.length} / ${TREASURES.length}</em>`));
  grid.appendChild(gems);
  app.screen.append(top, grid);
  audio.say(giftReady() ? 'alb:gift' : store.allCollected() ? 'alb:shiny' : 'alb:pick');
}

function openGift(app, i) {
  const st = store.getState();
  st.gifts.push(i); store.addStars('album', GIFT);
  audio.sfx.tada(); confetti();
  const { card, close } = overlay('reward album-gift');
  card.append(el('div', 'reward-label', `Albumas „${ALBUMS[i].name}“ surinktas!`), el('div', 'reward-sticker new', '🏆'), el('div', 'reward-unlock', `+${GIFT} ⭐`),
    button('big next', '✔', () => { audio.stop(); close(); showAlbums(app); }));
  audio.say('alb:done');
}

// ---------- vienas albumas ----------
export function showAlbum(app, i, fresh = []) {
  if (!app.enter('album', 'album', () => showAlbums(app))) return;
  const st = store.getState(), a = ALBUMS[i], p = progress(i), active = store.activeAlbum() === i, all = p.n === p.all;
  app.screen.style.setProperty('--c', a.color);
  const top = el('div', 'world-top'), grid = el('div', 'album-grid' + (p.all > 24 ? ' many' : ''));
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', a.name), el('div', 'pill', all && (p.shiny || store.allCollected()) ? `✨ <b>${p.shiny} / ${p.all}</b>` : `📒 <b>${p.n} / ${p.all}</b>`));
  const collectable = p.shiny < p.all && (!all || store.allCollected());
  if (collectable && !active) top.append(button('pill alb-pick', '📌 <b>Rinkti šį</b>', () => { audio.sfx.good(); store.chooseAlbum(i); showAlbum(app, i); audio.say('alb:now'); }));
  if (active && collectable) {
    const left = packsLeft();
    top.append(button('pill alb-pack' + (left ? '' : ' none'), `🎁 <b>${left ? `${PACK.price} ⭐` : 'rytoj'}</b>`, () => buyPack(app, i)));
  }
  albumRange(i).forEach((x, k) => {
    const has = st.stickers.includes(x), c = el('button', 'sticker' + (has ? ' has' : '') + (st.shiny.includes(x) ? ' shiny' : '') + (fresh.includes(x) ? ' fresh' : ''));
    if (has) c.appendChild(stickerFace(STICKERS[x])); else c.textContent = '?';
    c.style.animationDelay = k * 0.02 + 's';
    if (has) tap(c, () => { audio.sfx.sparkle(); animate(c, 'wiggle', 600); if (STICKERS[x][0] === '@') audio.say('fam:' + STICKERS[x].slice(1)); });
    grid.appendChild(c);
  });
  app.screen.append(top, grid);
  if (!fresh.length) audio.say('alb:' + a.id);
}

function buyPack(app, i) {
  if (!packsLeft()) { audio.sfx.bad(); audio.say('alb:tomorrow'); return; }
  if (store.purse() < PACK.price) { audio.sfx.bad(); audio.say('alb:poor'); return; }
  audio.sfx.tap();
  payStars({ node: el('div', 'pic emoji', '🎁'), price: PACK.price, say: ['alb:pack'], onPaid() {
    const st = store.getState();
    store.spend(PACK.price);
    st.packs = { day: store.today(), n: PACK.perDay - packsLeft() + 1 };
    const got = Array.from({ length: PACK.size }, () => store.giveSticker());
    store.save();
    audio.sfx.tada(); confetti();
    const { card, close } = overlay('reward pack'), row = el('div', 'pack-row');
    got.forEach((g, k) => { const s = el('div', 'sticker has' + (g.shiny ? ' shiny' : '')); s.appendChild(stickerFace(STICKERS[g.sticker])); s.style.animationDelay = 0.3 + k * 0.35 + 's'; row.appendChild(s); });
    card.append(el('div', 'reward-label', 'Nauji lipdukai!'), row, button('big next', '✔', () => { audio.stop(); close(); if (giftReady()) showAlbums(app); else showAlbum(app, i, got.map(g => g.sticker)); }));
    audio.say('alb:open');
  } });
}

// ---------- nuotykių lobiai ----------
export function showGems(app, page = 0) {
  if (!app.enter('album', 'album', () => showAlbums(app))) return;
  const st = store.getState(), pages = Math.ceil(TREASURES.length / GEMS), top = el('div', 'world-top'), grid = el('div', 'album-grid gems');
  app.screen.style.setProperty('--c', '#12B5C4');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', 'Nuotykių lobiai'), el('div', 'pill', `💎 <b>${st.treasures.length} / ${TREASURES.length}</b>`));
  for (let k = 0; k < pages; k++) {
    const b = button('pill album-tab' + (k === page ? ' on' : ''), `<b>${k + 1}</b>`, () => { if (k !== page) { audio.sfx.flip(); showGems(app, k); } });
    top.appendChild(b);
  }
  TREASURES.slice(page * GEMS, (page + 1) * GEMS).forEach((s, k) => {
    const has = st.treasures.includes(page * GEMS + k), c = el('button', 'sticker' + (has ? ' has' : ''), has ? s : '?');
    c.style.animationDelay = k * 0.02 + 's';
    if (has) tap(c, () => { audio.sfx.sparkle(); animate(c, 'wiggle', 600); });
    grid.appendChild(c);
  });
  app.screen.append(top, grid);
}
export const ALBUM_PHRASES = ['alb:pick', 'alb:gift', 'alb:done', 'alb:now', 'alb:pack', 'alb:open', 'alb:tomorrow', 'alb:poor', 'alb:shiny', 'alb:full', ...ALBUMS.map(a => 'alb:' + a.id)];
