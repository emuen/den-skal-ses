/* What the family sees and taps. The rules are in logic.js, storage in store.js, search in catalog.js. */
"use strict";
(function () {
  const L = window.Logic, C = window.Catalog, $app = document.getElementById('app');
  const isDemo = /^#demo/.test(location.hash) || !!window.DSS_DEMO;
  /* Production and beta share an address, so each remembers under its own folder name. */
  const spot = 'den-skal-ses:' + location.pathname.replace(/[^/]*$/, '');
  const memory = {
    get: k => { try { return localStorage.getItem(spot + k) || ''; } catch (e) { return ''; } },
    set: (k, v) => { try { localStorage.setItem(spot + k, v); } catch (e) { /* private browsing: asked again next time */ } }
  };
  const remembered = k => { try { return JSON.parse(memory.get(k)) || []; } catch (e) { return []; } };
  const s = { store: null, code: '', me: '', family: null, type: '', sort: 'new', open: new Set(), hidden: [], told: [], strips: null, offline: false, busy: 0 };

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
  let toastTimer;
  function toast(text, action, run) {
    clearTimeout(toastTimer);
    const close = () => document.getElementById('toast').replaceChildren();
    /* A dialog covers everything else, so the message has to be inside it. */
    (document.querySelector('dialog[open]') || document.body).append(document.getElementById('toast'));
    document.getElementById('toast').replaceChildren(h('div', {}, text, action && h('button', { onclick: () => { close(); run(); } }, action)));
    toastTimer = setTimeout(close, action ? 7000 : 3500);
  }
  const SAY = { network: 'Ingen forbindelse. Prøv igen om lidt.', refused: 'Det blev ikke gemt. Prøv igen.', missing: 'Den er lige blevet fjernet fra listen.', exists: 'Den er lige blevet tilføjet af en anden.' };

  /* ---- the list, kept up to date ---- */
  async function refresh() {
    if (s.busy) return;
    try { const f = await s.store.load(); if (s.busy) return; const same = !s.offline && JSON.stringify(f) === JSON.stringify(s.family); s.family = f; s.offline = false; if (!same) draw(); }
    catch (e) { if (!s.family) throw e; if (!s.offline) { s.offline = true; draw(); } }
  }
  /* Shows a change at once, saves it, and always ends with what is really stored. */
  async function change(apply, save) {
    apply(); draw(); s.busy++; let failed = null;
    try { await save(); } catch (e) { failed = e.kind || 'network'; }
    s.busy--;
    if (failed) toast(SAY[failed]);
    await refresh().catch(() => {});
    return failed;
  }
  const swap = (id, f) => { s.family.titles = s.family.titles.map(t => (t.id === id ? f(t) : t)); };
  function vote(t, tapped) {
    const v = L.nextVote((t.votes || {})[s.me] || 0, tapped);
    return change(() => swap(t.id, x => L.withVote(x, s.me, v)), () => s.store.vote(t.id, s.me, v));
  }
  /* Only whoever put it on the list can take it off, for everybody. Everybody else can hide it, for themselves. */
  async function remove(t) {
    const failed = await change(() => { s.family.titles = s.family.titles.filter(x => x.id !== t.id); }, () => s.store.remove(t.id));
    if (!failed) toast(t.title + ' er fjernet for alle.', 'Fortryd', () => change(() => s.family.titles.push(t), () => s.store.add(Object.assign({}, t, { votes: Object.assign({}, t.votes, { [t.by]: L.LIKE }) }))));
  }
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
  function card(t) {
    const mine = (t.votes || {})[s.me] || 0, m = s.family.members, own = t.by === s.me, v = L.verdict(t, m, s.me), want = L.interest(t, m, s.me), open = s.open.has(t.id);
    const fresh = s.strips && want && s.strips[t.id] !== want;   // stuck on once, not at every redraw
    const button = (value, cls, text) => h('button', { className: 'answer ' + cls, 'aria-pressed': String(mine === value), id: cls + '-' + t.id, onclick: () => vote(t, value) }, text);
    return h('li', { className: 'card', id: t.id },
      h('div', { className: 'verdict' + (v.split ? ' split' : '') }, h('p', { className: 'say' }, v.text), v.detail && h('p', {}, v.detail)),
      h('div', { className: 'film' }, poster(t, 'w185'),
        h('div', {},
          h('h2', {}, t.title),
          h('p', { className: 'facts' }, kind(t)),
          t.overview && h('button', { className: 'about', id: 'about-' + t.id, 'aria-expanded': String(open), onclick: () => { open ? s.open.delete(t.id) : s.open.add(t.id); draw(); } }, t.overview))),
      want && h('p', { className: 'strip' + (fresh ? ' fresh' : '') }, want),
      !own && h('div', { className: 'answers', role: 'group', 'aria-label': 'Hvad siger du til ' + t.title }, button(L.WANT, 'want', 'Vil se den'), button(L.LIKE, 'yes', 'Anbefaler'), button(L.DISLIKE, 'no', 'Ikke god')),
      h('div', { className: 'foot' },
        h('a', { href: L.justwatch(t), target: '_blank', rel: 'noopener', 'aria-label': 'Hvor kan jeg se den? ' + t.title + ' på JustWatch' }, 'Hvor kan jeg se den?'),
        own ? h('button', { className: 'quiet', 'aria-label': 'Fjern ' + t.title + ' for alle', onclick: () => remove(t) }, 'Fjern')
          : h('button', { className: 'quiet', 'aria-label': 'Skjul ' + t.title + ' for mig', onclick: () => hide(t) }, 'Skjul')));
  }
  function newsNote() {
    const items = L.news(s.family.titles, s.family.members, s.me, s.told); if (!items.length) return null;
    return h('div', { className: 'news', role: 'status' }, h('div', {}, items.slice(0, 3).map(n => h('p', {}, n.text)), items.length > 3 && h('p', {}, 'Og ' + (items.length - 3) + ' mere.')),
      h('button', { className: 'quiet', id: 'told', onclick: () => { s.told = [...s.told, ...items.flatMap(n => n.keys)]; memory.set('told', JSON.stringify(s.told)); draw(); } }, 'OK'));
  }
  const credit = () => h('p', { className: 'credit' }, !isDemo && h('img', { alt: '', onerror: e => e.target.remove(), src: 'https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg' }), 'This product uses the TMDB API but is not endorsed or certified by TMDB.');

  function draw() {
    if (!s.family) return;
    if (!s.family.members[s.me]) return whoAreYou();
    const seen = s.family.titles.filter(t => t.by === s.me || !s.hidden.includes(t.id)), list = L.arrange(seen, s.type, s.sort), focus = document.activeElement && document.activeElement.id;
    const seg = (v, text) => h('button', { id: 'seg-' + v, 'aria-pressed': String(s.type === v), onclick: () => { s.type = v; draw(); } }, text);
    $app.replaceChildren(
      h('header', { className: 'top' }, h('div', { className: 'wrap' }, h('h1', {}, 'Den skal ses'), h('button', { className: 'me', id: 'me', 'aria-label': 'Du er ' + s.family.members[s.me].name + '. Åbn familien', onclick: familySheet }, s.family.members[s.me].name))),
      h('main', { className: 'wrap' },
        s.offline && h('p', { className: 'note' }, 'Ingen forbindelse. Du ser listen, som den var sidst.'),
        newsNote(),
        s.family.titles.length > 0 && h('div', { className: 'bar' },
          h('div', { className: 'seg', role: 'group', 'aria-label': 'Vis' }, seg('', 'Alle'), seg('movie', 'Film'), seg('tv', 'Serier')),
          h('select', { id: 'sort', 'aria-label': 'Rækkefølge', onchange: e => { s.sort = e.target.value; draw(); } }, h('option', { value: 'new', selected: s.sort === 'new' }, 'Nyeste'), h('option', { value: 'best', selected: s.sort === 'best' }, 'Mest anbefalet'))),
        list.length ? h('ul', { className: 'list' }, list.map(card))
          : h('div', { className: 'empty' }, h('h2', {}, seen.length ? (s.type === 'tv' ? 'Ingen serier endnu' : 'Ingen film endnu') : s.family.titles.length ? 'Du har skjult det hele' : 'Listen er tom'), h('p', {}, 'Hvad har du set, som resten af familien også skal se?')),
        credit()),
      h('button', { className: 'main add', id: 'add', onclick: addSheet }, 'Anbefal noget'));
    s.strips = Object.fromEntries(s.family.titles.map(t => [t.id, L.interest(t, s.family.members, s.me)]));
    if (focus && document.getElementById(focus)) document.getElementById(focus).focus({ preventScroll: true });
  }

  /* ---- dialogs ---- */
  function sheet(title, ...content) {
    const d = h('dialog', { 'aria-label': title }, h('div', { className: 'sheet' }, h('header', {}, h('h2', {}, title), h('button', { className: 'quiet', onclick: () => d.close() }, 'Luk')), ...content));
    d.addEventListener('close', () => { document.body.append(document.getElementById('toast')); d.remove(); });
    document.body.append(d); d.showModal(); return d;
  }
  function addSheet() {
    const catalog = isDemo ? C.demo(window.Demo.catalog) : C.tmdb(window.DSS_CONFIG.relay, s.code);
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
        const full = Object.assign({}, await catalog.complete(t), { by: s.me, at: Date.now(), votes: { [s.me]: L.LIKE } });
        let failed = await change(() => { if (!on()) s.family.titles.push(full); }, () => s.store.add(full));
        /* Somebody else got there first: then this counts as a like on theirs. */
        if (failed === 'exists') failed = await change(() => {}, () => s.store.vote(t.id, s.me, L.LIKE));
        if (failed) { b.disabled = false; return; }
        d.close(); s.type = ''; s.sort = 'new'; draw(); scrollTo(0, 0); toast(t.title + ' er på listen.');
      } }, back ? 'Vis igen' : on() ? 'På listen' : 'Tilføj');
      return h('li', { className: 'hit' }, poster(t, 'w92'), h('div', {}, h('h2', {}, t.title), h('p', {}, kind(t)), t.overview && h('p', {}, t.overview)), b);
    }
    const field = h('input', { className: 'field', type: 'search', id: 'search', placeholder: 'Søg efter en film eller serie', 'aria-label': 'Søg efter en film eller serie', autocomplete: 'off', enterKeyHint: 'search',
      oninput: e => { clearTimeout(timer); timer = setTimeout(() => search(e.target.value.trim()), 250); },
      onkeydown: e => { if (e.key === 'Enter') e.target.blur(); } });
    const d = sheet('Anbefal noget', field, info, hits); field.focus();
  }
  const link = () => location.origin + location.pathname + '#familie=' + s.code;
  function invite() {
    if (isDemo) return toast('Invitationer virker først i den rigtige udgave.');
    if (navigator.share) return navigator.share({ title: 'Den skal ses', text: 'Vores fælles liste over film og serier', url: link() }).catch(() => {});
    return navigator.clipboard.writeText(link()).then(() => toast('Linket er kopieret.'), () => prompt('Kopiér linket:', link()));
  }
  function familySheet() {
    const d = sheet('Familien', h('div', { className: 'stack' },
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
        try { await s.store.setMember(id, n); s.family.members[id] = { name: n }; become(id); done(); }
        catch (x) { toast(SAY[x.kind] || SAY.network); e.submitter && (e.submitter.disabled = false); }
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
    s.code = code; s.store = isDemo ? window.Store.demo(window.Demo.family) : window.Store.firestore(window.DSS_CONFIG.projectId, code, window.DSS_CONFIG.base);
    s.family = null; s.strips = null; s.offline = false; s.hidden = hidden(); s.told = remembered('told');
    await refresh();
    if (isDemo) { s.me = window.Demo.me; return draw(); }
    /* The code stays in the address, so a shortcut on the home screen opens the same family. */
    memory.set('code', code); history.replaceState(null, '', '#familie=' + code);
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
  const look = () => { if (!document.hidden && s.family && !isDemo) refresh(); };
  document.addEventListener('visibilitychange', look);
  setInterval(look, 60000);
  window.addEventListener('hashchange', () => { const c = L.codeFrom(location.hash); if (c && c !== s.code) open(); });
  open();
})();
