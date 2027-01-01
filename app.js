/* What the family sees and taps. The rules are in logic.js, storage in store.js, search in catalog.js. */
"use strict";
(function () {
  const L = window.Logic, C = window.Catalog, $app = document.getElementById('app');
  const isDemo = /^#demo/.test(location.hash) || !!window.DSS_DEMO;
  /* Production and beta share an address, so each remembers under its own folder name. */
  const spot = 'den-skal-ses:' + location.pathname.replace(/[^/]*$/, '');
  const nothing = { get: () => '', set: () => {} };   // the demo remembers nothing
  const memory = isDemo ? nothing : {
    get: k => { try { return localStorage.getItem(spot + k) || ''; } catch (e) { return ''; } },
    set: (k, v) => { try { localStorage.setItem(spot + k, v); } catch (e) { /* private browsing: asked again next time */ } }
  };
  const remembered = k => { try { return JSON.parse(memory.get(k)) || []; } catch (e) { return []; } };
  const s = { store: null, sync: null, code: '', me: '', family: null, type: '', sort: 'new', hidden: [], told: [], strips: null, leaving: null, goTo: '' };

  /* Builds elements; text is always text, never markup, whatever a title or a name contains. */
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === undefined || v === false) return;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && !k.startsWith('aria') && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    });
    e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
    return e;
  }
  /* A short message at the bottom. Returns a function that closes it, if it is still the one showing. */
  function toast(text, action, run) {
    const place = document.getElementById('toast');
    const close = () => message.remove();
    const message = h('div', {}, text, action && h('button', { onclick: () => { close(); run(); } }, action));
    /* A dialog covers everything else, so the message has to be inside it. */
    (document.querySelector('dialog[open]:not(.going)') || document.body).append(place);
    place.replaceChildren(message);
    setTimeout(close, action ? UNDO_TIME : 3500);
    return close;
  }
  const UNDO_TIME = 7000;
  const SAY = { network: 'Ingen forbindelse. Prøv igen om lidt.', refused: 'Det blev ikke gemt. Prøv igen.', missing: 'Den er lige blevet fjernet fra listen.', exists: 'Den er lige blevet tilføjet af en anden.' };

  /* ---- changing the list (sync.js keeps it in step) ---- */
  /* Who is holding the phone, and which list is open. Taken at the tap and used for everything the tap leads to, because
     a save may wait its turn and somebody else may have the phone by then. */
  const now = () => ({ person: s.me, store: s.store, sync: s.sync });
  async function change(at, apply, save) {
    const failed = await at.sync.change(apply, () => save(at.store));
    if (failed) whenSeen(() => toast(SAY[failed] || SAY.network));
    return failed;
  }
  function whenSeen(tell) {
    if (!document.hidden) return tell();
    document.addEventListener('visibilitychange', tell, { once: true });
  }
  const withTitles = f => family => Object.assign({}, family, { titles: f(family.titles) });
  const adding = t => withTitles(titles => (titles.some(x => x.id === t.id) ? titles : [...titles, t]));
  const answering = (id, person, v) => withTitles(titles => titles.map(t => (t.id === id ? L.withVote(t, person, v) : t)));
  const removing = id => withTitles(titles => titles.filter(t => t.id !== id));

  const answer = (at, id, v) => change(at, answering(id, at.person, v), store => store.vote(id, at.person, v));
  const vote = (t, tapped) => answer(now(), t.id, L.nextVote((t.votes || {})[s.me] || 0, tapped));

  /* Only whoever put it on the list can take it off, for everybody. It leaves the screen at once but is not removed
     until "Fortryd" has run out, so undoing it can't lose what anybody has answered. Putting the phone away removes it at once; shutting
     the app completely before then leaves it on the list, which is the safe side to be wrong on. */
  function remove(t) {
    finishRemoving();
    const close = toast(t.title + ' er fjernet for alle.', 'Fortryd', () => { clearTimeout(s.leaving.timer); s.leaving = null; draw(); });
    s.leaving = { id: t.id, at: now(), close, timer: setTimeout(finishRemoving, UNDO_TIME) };
    draw();
  }
  function finishRemoving() {
    if (!s.leaving) return;
    const { id, at, close, timer } = s.leaving;
    clearTimeout(timer);
    close();
    s.leaving = null;
    change(at, removing(id), store => store.remove(id));
  }
  /* Everybody else can hide it, for themselves. */
  const hidden = () => remembered('hidden');
  const setHidden = ids => { memory.set('hidden', JSON.stringify(ids)); s.hidden = ids; draw(); };
  const show = id => setHidden(s.hidden.filter(x => x !== id));
  function hide(t) { setHidden([...s.hidden, t.id]); toast(t.title + ' er skjult, kun for dig.', 'Fortryd', () => show(t.id)); }

  /* ---- pieces ---- */
  const kind = t => (t.type === 'tv' ? 'Serie' : 'Film') + (t.year ? ' · ' + t.year : '');
  const posters = new Map();   // kept between redraws, so pictures don't blink when somebody votes
  function poster(t, size) {
    const key = size + t.poster; if (t.poster && size === 'w185' && posters.has(key)) return posters.get(key);
    const blank = () => h('div', { className: 'poster blank ink' + [...t.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 3, 'aria-hidden': 'true' }, t.title);
    if (!t.poster) return blank();
    const img = h('img', { className: 'poster', alt: '', loading: 'lazy', src: C.poster(t, size) });
    img.addEventListener('error', () => { const b = blank(); posters.set(key, b); img.replaceWith(b); });
    posters.set(key, img); return img;
  }
  /* A hat is drawn, not typed, so it looks the same on every phone. One colour: on a filled one the band is left open. */
  const HAT = ['M21 40C21 27 24 14 31 9C36 5.5 42 9.5 49 9.5C56 9.5 62 5 68 9C75 14 78 27 79 40', 'M3 43C12 37 30 41 50 41C70 41 86 36 97 40C95 51 76 56 50 56C26 56 7 53 3 43z'];
  const FILLED = ['M22 31C23 21 26 13 31 9C36 5.5 42 9.5 49 9.5C56 9.5 62 5 68 9C74 13 77 21 78 31Q50 36.5 22 31z', HAT[1]];
  function hat(filled) {
    const drawn = (tag, attributes) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attributes).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const svg = drawn('svg', { viewBox: '0 0 100 60', class: 'hat' + (filled ? ' filled' : ''), 'aria-hidden': 'true' });
    svg.append(...(filled ? FILLED : HAT).map(d => drawn('path', { d })));
    return svg;
  }
  const FIVE = [1, 2, 3, 4, 5];
  function rating(r) {
    return h('li', {}, r.name + ' ', h('span', { className: 'hats', role: 'img', 'aria-label': r.hats + ' af 5 hatte' }, FIVE.map(n => hat(n <= r.hats))));
  }
  /* Seen it: one to five hats. Not seen it: "Vil se den", which is no longer offered to somebody who has: they have given
     hats, or recommend it too because they added it at the same moment as somebody else. */
  function answers(t, mine) {
    const given = L.hatsOf(mine), seen = given > 0 || mine === L.RECOMMENDS;
    const give = n => h('button', {
      id: 'hat' + n + '-' + t.id, 'aria-label': n + (n === 1 ? ' hat' : ' hatte'), 'aria-pressed': String(n === given),
      onclick: () => vote(t, L.hatted(n))
    }, hat(n <= given));
    const want = () => h('button', {
      className: 'answer want', id: 'want-' + t.id, 'aria-pressed': String(mine === L.WANT), onclick: () => vote(t, L.WANT)
    }, 'Vil se den');
    return h('div', { className: 'answers', role: 'group', 'aria-label': 'Hvad siger du til ' + t.title },
      h('div', { className: 'rate' }, h('span', {}, given ? 'Du gav' : seen ? 'Giv hatte' : 'Set den?'), h('div', { className: 'give' }, FIVE.map(give))),
      !seen && want());
  }
  /* The first service that streams a title, in the corner of its card; all of them stand on the page about the title. Asked for
     when the card comes near the screen, and kept between redraws like the posters. Without an answer the corner is empty. */
  const streams = new Map();
  const near = new IntersectionObserver(seen => seen.filter(x => x.isIntersecting).forEach(x => { near.unobserve(x.target); x.target.fill(); }), { rootMargin: '600px' });
  function streamsOn(t) {
    if (streams.has(t.id)) return streams.get(t.id);
    const line = h('p', { className: 'streams' });
    line.fill = async () => {
      try {
        const places = L.streaming((await theCatalog().about(t)).where);
        if (places.length) line.textContent = 'Streames på ' + places[0] + (places.length > 1 ? ' m.fl.' : '');
      } catch (e) { streams.delete(t.id); }
    };
    streams.set(t.id, line); near.observe(line); return line;
  }
  function card(t) {
    const mine = (t.votes || {})[s.me] || 0, m = s.family.members, own = t.by === s.me, v = L.verdict(t, m, s.me), want = L.interest(t, m, s.me);
    const fresh = s.strips && want && s.strips[t.id] !== want;   // stuck on once, not at every redraw
    return h('li', { className: 'card', id: t.id },
      h('div', { className: 'verdict ' + v.state }, h('p', { className: 'say' }, v.text), v.detail && h('p', {}, v.detail),
        v.ratings.length > 0 && h('ul', { className: 'ratings' }, v.ratings.map(rating))),
      h('div', { className: 'film' }, poster(t, 'w185'),
        h('div', {},
          h('h2', {}, t.title),
          h('p', { className: 'facts' }, kind(t)),
          t.overview && h('p', { className: 'about' }, t.overview),
          h('button', { className: 'more', id: 'more-' + t.id, 'aria-label': 'Mere om ' + t.title, onclick: () => titleSheet(t) }, 'Mere om ' + (t.type === 'tv' ? 'serien' : 'filmen')))),
      want && h('p', { className: 'strip' + (fresh ? ' fresh' : '') }, want),
      own ? h('div', { className: 'answers' }, h('button', { className: 'answer', id: 'tell-' + t.id, 'aria-label': 'Fortæl familien om ' + t.title, onclick: () => tell(t) }, 'Fortæl familien')) : answers(t, mine),
      h('div', { className: 'foot' }, streamsOn(t),
        own ? h('button', { className: 'quiet', 'aria-label': 'Fjern ' + t.title + ' for alle', onclick: () => remove(t) }, 'Fjern')
          : h('button', { className: 'quiet', 'aria-label': 'Skjul ' + t.title + ' for mig', onclick: () => hide(t) }, 'Skjul')));
  }
  function newsNote() {
    const items = L.news(s.family.titles, s.family.members, s.me, s.told); if (!items.length) return null;
    return h('div', { className: 'news', role: 'status' }, h('div', {}, items.slice(0, 3).map(n => h('p', {}, n.text)), items.length > 3 && h('p', {}, 'Og ' + (items.length - 3) + ' mere.')),
      h('button', { className: 'quiet', id: 'told', onclick: () => { s.told = [...s.told, ...items.flatMap(n => n.keys)]; memory.set('told', JSON.stringify(s.told)); draw(); } }, 'OK'));
  }
  const credit = () => h('p', { className: 'credit' }, !isDemo && h('img', { alt: '', onerror: e => e.target.remove(), src: 'https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg' }), 'This product uses the TMDB API but is not endorsed or certified by TMDB. Streamingtjenester fra JustWatch.');

  /* What this person has on the list: not what they have hidden or are just taking off. */
  const visible = () => s.family.titles.filter(t => (t.by === s.me || !s.hidden.includes(t.id)) && !(s.leaving && s.leaving.id === t.id));

  function filterBar() {
    const pick = (v, text) => h('button', { id: 'seg-' + v, 'aria-pressed': String(s.type === v), onclick: () => { s.type = v; draw(); } }, text);
    const option = (v, text) => h('option', { value: v, selected: s.sort === v }, text);
    return h('div', { className: 'bar' },
      h('div', { className: 'seg', role: 'group', 'aria-label': 'Vis' }, pick('', 'Alle'), pick('movie', 'Film'), pick('tv', 'Serier')),
      h('select', { id: 'sort', 'aria-label': 'Rækkefølge', onchange: e => { s.sort = e.target.value; draw(); } }, option('new', 'Nyeste'), option('best', 'Mest anbefalet')));
  }
  function emptyNote(titles) {
    const filtered = s.type === 'tv' ? 'Ingen serier endnu' : 'Ingen film endnu';
    const nothingLeft = s.family.titles.some(t => s.hidden.includes(t.id)) ? 'Du har skjult det hele' : 'Listen er tom';
    return h('div', { className: 'empty' }, h('h2', {}, titles.length ? filtered : nothingLeft), h('p', {}, 'Hvad har du set, som resten af familien også skal se?'));
  }

  function draw() {
    s.family = s.sync && s.sync.family;
    if (!s.family || !s.entered) return;
    if (!s.family.members[s.me]) return whoAreYou();
    const titles = visible(), list = L.arrange(titles, s.type, s.sort), focus = document.activeElement && document.activeElement.id;
    $app.replaceChildren(
      h('header', { className: 'top' }, h('div', { className: 'wrap' }, h('h1', {}, 'Den skal ses'), h('button', { className: 'me', id: 'me', 'aria-label': 'Du er ' + s.family.members[s.me].name + '. Åbn familien', onclick: familySheet }, s.family.members[s.me].name))),
      h('main', { className: 'wrap' },
        s.sync.offline && h('p', { className: 'note' }, 'Ingen forbindelse. Du ser listen, som den var sidst.'),
        newsNote(),
        titles.length > 0 && filterBar(),
        list.length ? h('ul', { className: 'list' }, list.map(card)) : emptyNote(titles),
        credit()),
      h('button', { className: 'main add', id: 'add', onclick: addSheet }, 'Anbefal noget'));
    s.strips = Object.fromEntries(s.family.titles.map(t => [t.id, L.interest(t, s.family.members, s.me)]));
    if (focus && document.getElementById(focus)) document.getElementById(focus).focus({ preventScroll: true });
    if (s.goTo) land();
  }
  /* Somebody was sent here from "Fortæl familien": straight to that title, also if they had hidden it. */
  function land() {
    const id = s.goTo; s.goTo = '';
    if (s.hidden.includes(id)) show(id);
    const place = document.getElementById(id);
    if (place) place.scrollIntoView(); else toast('Den er ikke på listen længere.');
  }
  const cleanAddress = () => history.replaceState(null, '', '#familie=' + s.code);
  /* The same, when the list is open already. What is under way, such as a save or a "Fortryd", goes on undisturbed. */
  async function goTo(id) {
    cleanAddress();
    document.querySelectorAll('dialog').forEach(d => d.close());
    await s.sync.refresh().catch(() => {});   // it may have been added a moment ago
    s.goTo = id; s.type = ''; draw();
  }

  /* ---- dialogs ---- */
  /* One sheet for everything that opens on top. It comes up from the bottom and goes the same four ways every time: the
     cross, a pull down in the handle or the title, a tap outside it, Escape. `tall` keeps the full height from the start, for content
     that arrives a little later, so the sheet doesn't jump. */
  const SHEET_OUT = 220;   // milliseconds: as long as .going takes in style.css
  const DRAG_PART = 0.3, FLICK = 0.6;   // pulled this much of its height, or this fast (px per ms), it goes
  const STILL = 100;   // milliseconds without moving: the finger has stopped, however fast it came
  function sheet(title, options, ...content) {
    const close = () => {
      if (d.classList.contains('going')) return;
      d.classList.add('going'); d.style.transform = '';
      setTimeout(() => d.close(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : SHEET_OUT);
    };
    const top = h('header', {}, h('div', { className: 'grip', 'aria-hidden': 'true' }),
      h('button', { className: 'cross', 'aria-label': 'Luk', onclick: close }, '✕'), h('h2', {}, title));
    const d = h('dialog', { 'aria-label': title, className: options.tall ? 'tall' : '' }, h('div', { className: 'sheet' }, top, h('div', { className: 'inside' }, ...content)));
    d.addEventListener('cancel', e => { e.preventDefault(); close(); });
    d.addEventListener('close', () => { document.body.append(document.getElementById('toast')); d.remove(); });
    /* Outside means both pressed and let go there, so marking text in a field can't close it. */
    let pressedOutside = false;
    d.addEventListener('pointerdown', e => { pressedOutside = e.target === d; });
    d.addEventListener('click', e => { if (e.target === d && pressedOutside) close(); });
    pullable(d, top, close);
    document.body.append(d); d.showModal();
    d.append(document.getElementById('toast'));   // a "Fortryd" already on the screen must stay within reach
    return { close };
  }
  function pullable(d, handle, close) {
    let pull = null;
    handle.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || d.classList.contains('going')) return;
      pull = { id: e.pointerId, from: e.clientY, by: 0, last: e.clientY, at: e.timeStamp, speed: 0 };
      handle.setPointerCapture(e.pointerId); d.classList.add('pulled');
    });
    handle.addEventListener('pointermove', e => {
      if (!pull || e.pointerId !== pull.id) return;
      if (e.timeStamp > pull.at) pull.speed = (e.clientY - pull.last) / (e.timeStamp - pull.at);
      pull.last = e.clientY; pull.at = e.timeStamp; pull.by = Math.max(0, e.clientY - pull.from);
      d.style.transform = 'translateY(' + pull.by + 'px)';
    });
    const letGo = e => {
      if (!pull || e.pointerId !== pull.id) return;
      const flicked = pull.speed > FLICK && e.timeStamp - pull.at < STILL;
      const away = e.type === 'pointerup' && (pull.by > d.offsetHeight * DRAG_PART || flicked);
      pull = null; d.classList.remove('pulled');
      if (away) close(); else d.style.transform = '';
    };
    handle.addEventListener('pointerup', letGo); handle.addEventListener('pointercancel', letGo);
  }

  const theCatalog = () => (isDemo ? C.demo(window.Demo.catalog) : C.tmdb(window.DSS_CONFIG.relay, s.code));
  const outside = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  /* More about one title. What is on the list already is there at once; the rest comes from TMDB. */
  async function titleSheet(t) {
    const say = text => h('p', { className: 'info', role: 'status' }, text);
    const body = h('div', { className: 'about-title' }, titleFacts(t, null), say('Henter mere …'));
    sheet(t.title, { tall: true }, body);
    try {
      const more = await theCatalog().about(t);
      body.replaceChildren(titleFacts(t, more), whereToSee(t, more), whoIsIn(t, more));
    } catch (e) {
      body.replaceChildren(titleFacts(t, null), say('Resten kan ikke hentes lige nu. Prøv igen om lidt.'), whereToSee(t, null));
    }
  }
  function titleFacts(t, more) {
    const m = more || {}, overview = t.overview || m.overview;
    const picture = m.picture && h('img', { className: 'picture', alt: '', src: C.picture(m.picture), onerror: e => e.target.remove() });
    return h('div', { className: 'stack' }, picture,
      h('p', { className: 'facts' }, [kind(t), m.length, (m.genres || []).join(', ')].filter(Boolean).join(' · ')),
      overview && h('p', {}, overview));
  }
  const pairs = rows => h('dl', {}, rows.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value))));
  function whereToSee(t, more) {
    const where = more ? more.where : [];
    return h('section', {}, h('h3', {}, 'Hvor kan den ses?'),
      where.length ? pairs(where.map(([how, places]) => [how, places.join(', ')])) : more && h('p', {}, 'Vi kender ingen danske tjenester, der har den lige nu.'),
      h('p', { className: 'source' }, where.length > 0 && 'Kilde: JustWatch. ', outside(L.justwatch(t), 'Se den på JustWatch')));
  }
  function whoIsIn(t, m) {
    const rows = [['Instruktør', m.directors], ['Skabt af', m.creators]].filter(([, x]) => x.length).map(([k, x]) => [k, x.join(', ')]);
    const cast = m.cast.map(p => h('li', {}, p.name, p.role && h('span', {}, ' som ' + p.role)));
    return h('section', {},
      (rows.length > 0 || cast.length > 0) && h('h3', {}, 'Hvem er med?'),
      rows.length > 0 && pairs(rows),
      cast.length > 0 && h('ul', { className: 'cast' }, cast),
      t.original && t.original !== t.title && h('p', { className: 'source' }, 'Originaltitel: ' + t.original),
      m.imdb && h('p', { className: 'source' }, outside(m.imdb, 'Se den på IMDb')));
  }
  function addSheet() {
    const catalog = theCatalog();
    const hits = h('ul', { className: 'hits' }), info = h('p', { className: 'info', role: 'status' }, isDemo ? 'I demoen kan du finde ti titler, fx Klaus eller Borgen.' : '');
    let timer, stop;
    async function search(text) {
      if (stop) stop.abort(); stop = new AbortController(); const mine = stop;
      if (text.length < 2) { hits.replaceChildren(); info.textContent = ''; return; }
      try {
        const found = await catalog.search(text, mine.signal); if (mine.signal.aborted) return;
        info.textContent = found.length ? '' : 'Ingen film eller serier hedder “' + text + '”. Prøv den originale titel.';
        hits.replaceChildren(...found.map(hit));
      } catch (e) {
        if (mine.signal.aborted) return;
        hits.replaceChildren(); info.textContent = 'Søgningen virker ikke lige nu. Prøv igen om lidt.';
      }
    }
    function hit(t) {
      const on = () => s.family.titles.some(x => x.id === t.id);
      const back = on() && s.hidden.includes(t.id);
      const b = h('button', { className: 'pick', disabled: on() && !back, 'aria-label': back ? 'Vis ' + t.title + ' igen' : on() ? t.title + ' er på listen' : 'Tilføj ' + t.title, onclick: async () => {
        b.disabled = true;
        if (back) { d.close(); return show(t.id); }
        const at = now(), details = await catalog.complete(t);
        const full = Object.assign({}, details, { by: at.person, at: Date.now(), votes: { [at.person]: L.RECOMMENDS } });
        let failed = await change(at, adding(full), store => store.add(full));
        /* Somebody else got there first: then this counts as recommending theirs. */
        if (failed === 'exists') failed = await answer(at, t.id, L.RECOMMENDS);
        if (failed) { b.disabled = false; return; }
        d.close(); s.type = ''; s.sort = 'new'; draw(); scrollTo(0, 0); toast(t.title + ' er på listen.');
      } }, back ? 'Vis igen' : on() ? 'På listen' : 'Tilføj');
      return h('li', { className: 'hit' }, poster(t, 'w92'), h('div', {}, h('h2', {}, t.title), h('p', {}, kind(t)), t.overview && h('p', {}, t.overview)), b);
    }
    const field = h('input', { className: 'field', type: 'search', id: 'search', placeholder: 'Søg efter en film eller serie', 'aria-label': 'Søg efter en film eller serie', autocomplete: 'off', enterKeyHint: 'search',
      oninput: e => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value.trim()), 250); },
      onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    const d = sheet('Anbefal noget', { tall: true }, field, info, hits); field.focus();
  }
  const shareLink = id => L.shareLink(window.DSS_CONFIG.relay, /\/beta\/[^/]*$/.test(location.pathname), s.code, id);
  function send(what) {
    if (isDemo) return toast('Man kan først dele i den rigtige udgave.');
    if (navigator.share) return navigator.share(what).catch(() => {});
    return navigator.clipboard.writeText(what.url).then(() => toast('Linket er kopieret.'), () => prompt('Kopiér linket:', what.url));
  }
  const invite = () => send({ title: 'Den skal ses', url: shareLink() });
  /* Only the link: everything worth saying is on the card Messenger makes of it. */
  const tell = t => send({ title: t.title, url: shareLink(t.id) });
  function familySheet() {
    const d = sheet('Familien', {}, h('div', { className: 'stack' },
      h('p', {}, 'Alle med linket kan se listen og stemme. Del det kun med familien.'),
      h('button', { className: 'main', onclick: invite }, 'Inviter med link'),
      s.hidden.length > 0 && h('p', {}, h('button', { className: 'answer', onclick: () => { d.close(); setHidden([]); } }, 'Vis alt, du har skjult (' + s.hidden.length + ')')),
      h('h3', {}, 'Hvem er du?'), people(() => d.close())));
  }

  /* ---- first time ---- */
  function become(id) { s.me = id; memory.set('me', id); draw(); }
  function people(done) {
    const m = s.family.members, name = h('input', { className: 'field', id: 'name', maxLength: 30, autocomplete: 'given-name' });
    return h('div', {},
      h('div', { className: 'people' }, Object.entries(m).sort((a, b) => a[1].name.localeCompare(b[1].name, 'da')).map(([id, p]) => h('button', { 'aria-pressed': String(id === s.me), onclick: () => { become(id); done(); } }, p.name))),
      h('form', { onsubmit: async e => {
        e.preventDefault(); const n = name.value.trim(); if (!n) return;
        const known = Object.keys(m).find(id => m[id].name.toLowerCase() === n.toLowerCase());
        if (known) { become(known); return done(); }
        const id = L.newPerson(); e.submitter && (e.submitter.disabled = true);
        const failed = await change(now(), family => Object.assign({}, family, { members: Object.assign({}, family.members, { [id]: { name: n } }) }), store => store.setMember(id, n));
        if (failed) { e.submitter && (e.submitter.disabled = false); return; }
        become(id); done();
      } }, h('label', { htmlFor: 'name' }, Object.keys(m).length ? 'Står du der ikke? Skriv dit navn' : 'Hvad hedder du?'), name, h('button', { className: 'main' }, 'Det er mig')));
  }
  const page = (...x) => $app.replaceChildren(h('main', { className: 'welcome' }, h('h1', {}, 'Den skal ses'), ...x));
  function whoAreYou() {
    if (document.getElementById('name')) return;   // don't wipe what is being typed
    page(h('p', {}, 'Familiens liste over film og serier, der er værd at se. Hvem er du?'), people(() => {}));
  }
  function start() {
    page(h('p', {}, 'En fælles liste over film og serier, som familien anbefaler hinanden.'),
      h('p', { style: 'margin-top:12px' }, 'Listen er kun for familien. Bed om linket, og åbn det her på telefonen.'),
      h('p', { style: 'margin-top:20px' }, h('a', { href: '#demo', onclick: () => setTimeout(() => location.reload()) }, 'Prøv den med en opdigtet familie')));
  }
  async function enter(code) {
    finishRemoving();   // in the list being left
    s.code = code; s.store = isDemo ? window.Store.demo(window.Demo.family) : window.Store.firestore(window.DSS_CONFIG.projectId, code, window.DSS_CONFIG.base);
    s.goTo = L.titleFrom(location.hash); s.type = ''; s.family = null; s.strips = null; s.leaving = null; s.entered = false; s.hidden = hidden(); s.told = remembered('told');
    const sync = window.Sync.start(s.store, () => { if (s.sync === sync) draw(); });
    s.sync = sync;
    await sync.refresh();
    s.entered = true;
    if (isDemo) { s.me = window.Demo.me; return draw(); }
    /* The code stays in the address, so a shortcut on the home screen opens the same family. */
    memory.set('code', code); cleanAddress();
    s.me = memory.get('me'); draw();
  }
  async function open() {
    if (isDemo) return enter('demo');
    if (!window.DSS_CONFIG.projectId) return page(h('p', {}, 'Appen er ikke koblet til en database endnu.'), h('p', { style: 'margin-top:20px' }, h('a', { href: '#demo', onclick: () => setTimeout(() => location.reload()) }, 'Prøv den med en opdigtet familie')));
    const code = L.codeFrom(location.hash) || memory.get('code');
    if (!code) return start();
    page(h('p', {}, 'Henter listen …'));
    try { await enter(code); } catch (e) {
      const gone = e.kind === 'missing' || e.kind === 'refused';
      page(h('p', {}, gone ? 'Linket passer ikke til nogen familie. Bed om det igen, og åbn hele linket.' : SAY.network), h('button', { className: 'main', style: 'margin-top:20px', onclick: open }, 'Prøv igen'));
    }
  }
  function look() {
    if (document.hidden) return finishRemoving();   // while there still is time
    if (s.family && !isDemo) s.sync.refresh();
  }
  document.addEventListener('visibilitychange', look);
  setInterval(() => { if (!document.hidden) look(); }, 60000);
  window.addEventListener('hashchange', () => {
    const code = L.codeFrom(location.hash), title = L.titleFrom(location.hash);
    if (isDemo !== /^#demo/.test(location.hash) && !window.DSS_DEMO) return location.reload();   // between the demo and a family
    if (code && title && code === s.code && s.entered) goTo(title);
    else if (code && (code !== s.code || title)) open();
  });
  open();
})();
