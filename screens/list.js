/* The list: everything the family recommends, and the way in to the rest. */
import { mainButton, quietButton } from '../components/button.js';
import { card } from '../components/card.js';
import { message } from '../components/message.js';
import { h, showOnPage } from '../element.js';
import { arrange, interest, news, streaming } from '../logic.js';
import { giveAnswer, remove } from '../state/changes.js';
import { hide, markTold, show } from '../state/mine.js';
import { catalog, isDemo, redraw, session } from '../state/session.js';
import { tellAbout } from '../state/share.js';

const TMDB_LOGO =
  'https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';

/* `open` holds the ways to the other screens: title, add, family. */
export function showList(open) {
  const { family, me } = session;
  const titles = visibleTitles();
  const list = arrange(titles, session.type, session.sort);
  const focused = document.activeElement && document.activeElement.id;
  showOnPage(
    header(family.members[me].name, open.family),
    h(
      'main',
      { className: 'wrap' },
      session.sync.offline &&
        h('p', { className: 'note' }, 'Ingen forbindelse. Du ser listen, som den var sidst.'),
      newsNote(),
      titles.length > 0 && filterBar(),
      list.length
        ? h(
            'ul',
            { className: 'list' },
            list.map((title) => cardFor(title, open.title)),
          )
        : emptyNote(titles),
      credit(),
    ),
    mainButton('Anbefal noget', { className: 'add', id: 'add', onclick: open.add }),
  );
  session.strips = Object.fromEntries(family.titles.map((t) => [t.id, wantedBy(t)]));
  const again = focused && document.getElementById(focused);
  if (again) again.focus({ preventScroll: true });
  if (session.goTo) land();
}

/* Somebody was sent here from "Fortæl familien": straight to that title, also if they had hidden it. */
function land() {
  const id = session.goTo;
  session.goTo = '';
  if (session.hidden.includes(id)) show(id);
  const place = document.getElementById(id);
  if (place) place.scrollIntoView();
  else message('Den er ikke på listen længere.');
}

/* What this person has on the list: not what they have hidden or are just taking off. */
function visibleTitles() {
  const isHidden = (t) => t.by !== session.me && session.hidden.includes(t.id);
  const isLeaving = (t) => session.leaving && session.leaving.id === t.id;
  return session.family.titles.filter((t) => !isHidden(t) && !isLeaving(t));
}

const wantedBy = (title) => interest(title, session.family.members, session.me);

function cardFor(title, openTitle) {
  return card(title, {
    members: session.family.members,
    me: session.me,
    stripIsNew: session.strips && session.strips[title.id] !== wantedBy(title),
    placesOf: async (t) => streaming((await catalog().about(t)).where),
    on: {
      more: () => openTitle(title),
      tell: () => tellAbout(title),
      remove: () => remove(title),
      hide: () => hide(title),
      answer: (vote) => giveAnswer(title, vote),
    },
  });
}

function header(name, openFamily) {
  const me = {
    className: 'me',
    id: 'me',
    'aria-label': 'Du er ' + name + '. Åbn familien',
    onclick: openFamily,
  };
  return h(
    'header',
    { className: 'top' },
    h('div', { className: 'wrap' }, h('h1', {}, 'Den skal ses'), h('button', me, name)),
  );
}

/* Who wants to see what you recommended, until you have said OK to it. */
function newsNote() {
  const items = news(session.family.titles, session.family.members, session.me, session.told);
  if (!items.length) return null;
  const more = items.length - 3;
  return h(
    'div',
    { className: 'news', role: 'status' },
    h(
      'div',
      {},
      items.slice(0, 3).map((item) => h('p', {}, item.text)),
      more > 0 && h('p', {}, 'Og ' + more + ' mere.'),
    ),
    quietButton('OK', { id: 'told', onclick: () => markTold(items.flatMap((item) => item.keys)) }),
  );
}

function filterBar() {
  const choose = (what) => {
    Object.assign(session, what);
    redraw();
  };
  const type = (value, text) => {
    const pressed = String(session.type === value);
    const onclick = () => choose({ type: value });
    return h('button', { id: 'seg-' + value, 'aria-pressed': pressed, onclick }, text);
  };
  const order = (value, text) => h('option', { value, selected: session.sort === value }, text);
  const sort = {
    id: 'sort',
    'aria-label': 'Rækkefølge',
    onchange: (e) => choose({ sort: e.target.value }),
  };
  return h(
    'div',
    { className: 'bar' },
    h(
      'div',
      { className: 'seg', role: 'group', 'aria-label': 'Vis' },
      type('', 'Alle'),
      type('movie', 'Film'),
      type('tv', 'Serier'),
    ),
    h('select', sort, order('new', 'Nyeste'), order('best', 'Mest anbefalet')),
  );
}

function emptyNote(titles) {
  const filteredAway = session.type === 'tv' ? 'Ingen serier endnu' : 'Ingen film endnu';
  const hasHidden = session.family.titles.some((t) => session.hidden.includes(t.id));
  const nothingLeft = hasHidden ? 'Du har skjult det hele' : 'Listen er tom';
  return h(
    'div',
    { className: 'empty' },
    h('h2', {}, titles.length ? filteredAway : nothingLeft),
    h('p', {}, 'Hvad har du set, som resten af familien også skal se?'),
  );
}

function credit() {
  const logo = { alt: '', onerror: (e) => e.target.remove(), src: TMDB_LOGO };
  return h(
    'p',
    { className: 'credit' },
    !isDemo && h('img', logo),
    'This product uses the TMDB API but is not endorsed or certified by TMDB. Streamingtjenester fra JustWatch.',
  );
}
