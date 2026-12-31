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
  const s = { store: null, code: '', me: '', family: null, type: '', sort: 'new', open: new Set(), offline: false, busy: 0 };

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
  const thumb = down => {
    const box = h('span', { 'aria-hidden': 'true', style: 'display:contents' });
    box.innerHTML = '<svg viewBox="0 0 24 24"' + (down ? ' style="transform:rotate(180deg)"' : '') + '><path d="M7 11v9H3v-9zM7 11l4-8c1.7 0 3 1.3 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.1 6A2 2 0 0 1 18.4 20H7"/></svg>';
    return box;
  };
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
  async function remove(t) {
    const failed = await change(() => { s.family.titles = s.family.titles.filter(x => x.id !== t.id); }, () => s.store.remove(t.id));
    if (!failed) toast(t.title + ' er fjernet.', 'Fortryd', () => change(() => s.family.titles.push(t), () => s.store.add(t)));
  }

  /* ---- pieces ---- */
  const kind = t => (t.type === 'tv' ? 'Serie' : 'Film') + (t.year ? ' · ' + t.year : '');
  const SHADES = ['#2b3fbf', '#0b7a4b', '#a3286a', '#8a4b08', '#5b2ca0', '#0f6c81'];
  const posters = new Map();   // kept between redraws, so pictures don't blink when somebody votes
  function poster(t, size) {
    const key = size + t.poster; if (t.poster && size === 'w185' && posters.has(key)) return posters.get(key);
    const blank = () => h('div', { className: 'poster blank', style: 'background:' + SHADES[[...t.id].reduce((n, c) => n + c.charCodeAt(0), 0) % SHADES.length], 'aria-hidden': 'true' }, t.title);
    if (!t.poster) return blank();
    const img = h('img', { className: 'poster', alt: '', loading: 'lazy', src: C.poster(t, size) });
    img.addEventListener('error', () => { const b = blank(); posters.set(key, b); img.replaceWith(b); });
    posters.set(key, img); return img;
  }
  function card(t) {
    const mine = (t.votes || {})[s.me] || 0, m = s.family.members, yes = L.names(t, L.LIKE, m, s.me), no = L.names(t, L.DISLIKE, m, s.me), open = s.open.has(t.id);
    const button = (v, cls, text) => h('button', { className: 'vote ' + cls, 'aria-pressed': String(mine === v), id: cls + '-' + t.id, onclick: () => vote(t, v) }, thumb(v < 0), text, h('b', {}, String(L.count(t, v))));
    return h('li', { className: 'card', id: t.id },
      poster(t, 'w185'),
      h('div', {},
        h('h2', {}, t.title),
        h('p', { className: 'facts' }, kind(t) + ' · tilføjet af ' + (t.by === s.me ? 'dig' : (m[t.by] || {}).name || 'en i familien')),
        t.overview && h('button', { className: 'about', id: 'about-' + t.id, 'aria-expanded': String(open), onclick: () => { open ? s.open.delete(t.id) : s.open.add(t.id); draw(); } }, t.overview)),
      h('div', { className: 'votes' }, button(L.LIKE, 'yes', 'Anbefaler'), button(L.DISLIKE, 'no', 'Ikke god')),
      (yes || no) && h('p', { className: 'who' }, [yes && 'Anbefales af ' + yes + '.', no && 'Ikke noget for ' + no + '.'].filter(Boolean).join(' ')),
      h('div', { className: 'foot' },
        h('a', { href: L.justwatch(t), target: '_blank', rel: 'noopener', 'aria-label': 'Se hvor ' + t.title + ' streamer, på JustWatch' }, 'Find den på JustWatch'),
        t.by === s.me && h('button', { className: 'quiet', 'aria-label': 'Fjern ' + t.title, onclick: () => remove(t) }, 'Fjern')));
  }
  const credit = () => h('p', { className: 'credit' }, !isDemo && h('img', { alt: '', onerror: e => e.target.remove(), src: 'https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg' }), 'This product uses the TMDB API but is not endorsed or certified by TMDB.');

  function draw() {
    if (!s.family) return;
    if (!s.family.members[s.me]) return whoAreYou();
    const list = L.arrange(s.family.titles, s.type, s.sort), focus = document.activeElement && document.activeElement.id;
    const seg = (v, text) => h('button', { id: 'seg-' + v, 'aria-pressed': String(s.type === v), onclick: () => { s.type = v; draw(); } }, text);
    $app.replaceChildren(
      h('header', { className: 'top' }, h('div', { className: 'wrap' }, h('h1', {}, 'Den skal ses'), h('button', { className: 'me', id: 'me', 'aria-label': 'Du er ' + s.family.members[s.me].name + '. Åbn familien', onclick: familySheet }, s.family.members[s.me].name))),
      h('main', { className: 'wrap' },
        s.offline && h('p', { className: 'note' }, 'Ingen forbindelse. Du ser listen, som den var sidst.'),
        s.family.titles.length > 0 && h('div', { className: 'bar' },
          h('div', { className: 'seg', role: 'group', 'aria-label': 'Vis' }, seg('', 'Alle'), seg('movie', 'Film'), seg('tv', 'Serier')),
          h('select', { id: 'sort', 'aria-label': 'Rækkefølge', onchange: e => { s.sort = e.target.value; draw(); } }, h('option', { value: 'new', selected: s.sort === 'new' }, 'Nyeste'), h('option', { value: 'best', selected: s.sort === 'best' }, 'Mest anbefalet'))),
        list.length ? h('ul', { className: 'list', style: 'padding-left:0' }, list.map(card))
          : h('div', { className: 'empty' }, h('h2', {}, s.family.titles.length ? (s.type === 'tv' ? 'Ingen serier endnu' : 'Ingen film endnu') : 'Listen er tom'), h('p', {}, 'Hvad har du set, som resten af familien også skal se?')),
        credit()),
      h('button', { className: 'main add', id: 'add', onclick: addSheet }, 'Anbefal noget'));
    if (focus && document.getElementById(focus)) document.getElementById(focus).focus({ preventScroll: true });
  }

  /* ---- dialogs ---- */
  function sheet(title, ...content) {
    const d = h('dialog', { 'aria-label': title }, h('div', { className: 'sheet' }, h('header', {}, h('h2', {}, title), h('button', { className: 'quiet', onclick: () => d.close() }, 'Luk')), ...content));
    d.addEventListener('close', () => { document.body.append(document.getElementById('toast')); d.remove(); });
    document.body.append(d); d.showModal(); return d;
  }
  function addSheet() {
    const catalog = isDemo ? C.demo(window.Demo.catalog) : C.tmdb(s.family.tmdb);
    const hits = h('ul', { className: 'hits' }), info = h('p', { className: 'facts', role: 'status' }, isDemo ? 'I demoen kan du finde ti titler, fx Klaus eller Borgen.' : '');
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
        hits.replaceChildren(); info.textContent = e.kind === 'key' ? 'Nøglen til TMDB virker ikke. Ret den under dit navn øverst.' : 'Søgningen virker ikke lige nu. Prøv igen om lidt.';
      }
    }
    function hit(t) {
      const on = () => s.family.titles.some(x => x.id === t.id);
      const b = h('button', { className: 'pick', disabled: on(), 'aria-label': on() ? t.title + ' er på listen' : 'Tilføj ' + t.title, onclick: async () => {
        b.disabled = true;
        const full = Object.assign({}, await catalog.complete(t), { by: s.me, at: Date.now(), votes: { [s.me]: L.LIKE } });
        let failed = await change(() => { if (!on()) s.family.titles.push(full); }, () => s.store.add(full));
        /* Somebody else got there first: then this counts as a like on theirs. */
        if (failed === 'exists') failed = await change(() => {}, () => s.store.vote(t.id, s.me, L.LIKE));
        if (failed) { b.disabled = false; return; }
        d.close(); s.type = ''; s.sort = 'new'; draw(); scrollTo(0, 0); toast(t.title + ' er på listen.');
      } }, on() ? 'På listen' : 'Tilføj');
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
    const key = isDemo ? null : keyForm('Ny nøgle til TMDB', 'Gem', async k => { if (!await change(() => {}, () => s.store.setKey(k))) { d.close(); toast('Nøglen er skiftet.'); } });
    const d = sheet('Familien', h('div', { className: 'stack' },
      h('p', {}, 'Alle med linket kan se listen og stemme. Del det kun med familien.'),
      h('button', { className: 'main', onclick: invite }, 'Inviter med link'),
      h('p', { style: 'font-weight:600;margin-top:28px' }, 'Hvem er du?'), people(() => d.close()),
      key && h('details', { style: 'margin-top:28px' }, h('summary', { style: 'min-height:44px' }, 'Søgningen virker ikke?'), key)));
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
  const page = (...x) => $app.replaceChildren(h('main', { className: 'welcome' }, h('h1', {}, h('span', {}, 'Den skal ses')), ...x));
  function whoAreYou() {
    if (document.getElementById('name')) return;   // don't wipe what is being typed
    page(h('p', {}, 'Familiens liste over film og serier, der er værd at se. Hvem er du?'), people(() => {}));
  }
  function keyForm(label, action, save) {
    const field = h('input', { className: 'field', id: 'key', autocomplete: 'off', autocapitalize: 'off', spellcheck: false }), error = h('p', { role: 'status' });
    return h('form', { onsubmit: async e => {
      e.preventDefault(); const k = field.value.trim(); if (!k) return; error.textContent = '';
      try { await C.tmdb(k).check(); } catch (x) { error.textContent = x.kind === 'key' ? 'TMDB kender ikke den nøgle. Tjek, at du fik det hele med.' : 'Kunne ikke få fat i TMDB. Prøv igen.'; return; }
      try { await save(k); } catch (x) { error.textContent = SAY[x.kind] || SAY.network; }
    } }, h('label', { htmlFor: 'key' }, label), field, error, h('button', { className: 'main' }, action));
  }
  function start() {
    page(h('p', {}, 'En fælles liste over film og serier, som familien anbefaler hinanden.'),
      h('p', { style: 'margin-top:12px' }, 'Er din familie allerede i gang? Så bed om linket og åbn det.'),
      keyForm('Start en ny liste med din nøgle fra TMDB', 'Opret familiens liste', async k => {
        const code = L.newCode(); await window.Store.firestore(window.DSS_CONFIG.projectId, code, window.DSS_CONFIG.base).create(k); await enter(code);
      }));
  }
  async function enter(code) {
    s.code = code; s.store = isDemo ? window.Store.demo(window.Demo.family) : window.Store.firestore(window.DSS_CONFIG.projectId, code, window.DSS_CONFIG.base);
    s.family = null; s.offline = false;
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
