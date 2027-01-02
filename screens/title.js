/* More about one title. What is on the list already is there at once; the rest comes from TMDB. */
import { picture } from '../catalog.js';
import { sheet } from '../components/sheet.js';
import { h } from '../element.js';
import { justwatch, kindOf } from '../logic.js';
import { catalog } from '../state/session.js';

export async function openTitle(title) {
  const say = (text) => h('p', { className: 'info', role: 'status' }, text);
  const body = h('div', { className: 'about-title' }, facts(title, {}), say('Henter mere …'));
  sheet(title.title, { tall: true }, body);
  try {
    const more = await catalog().about(title);
    body.replaceChildren(facts(title, more), whereToSee(title, more.where), whoIsIn(title, more));
  } catch (e) {
    const sorry = say('Resten kan ikke hentes lige nu. Prøv igen om lidt.');
    body.replaceChildren(facts(title, {}), sorry, whereToSee(title, null));
  }
}

function facts(title, more) {
  const overview = title.overview || more.overview;
  const line = [kindOf(title), more.length, (more.genres || []).join(', ')];
  return h(
    'div',
    { className: 'stack' },
    more.picture &&
      h('img', {
        className: 'picture',
        alt: '',
        src: picture(more.picture),
        onerror: (e) => e.target.remove(),
      }),
    h('p', { className: 'facts' }, line.filter(Boolean).join(' · ')),
    overview && h('p', {}, overview),
  );
}

/* `where` is null when it couldn't be fetched: then only the way to JustWatch is there. */
function whereToSee(title, where) {
  const known = where && where.length > 0;
  return h(
    'section',
    {},
    h('h3', {}, 'Hvor kan den ses?'),
    known && pairs(where.map(([how, places]) => [how, places.join(', ')])),
    where && !known && h('p', {}, 'Vi kender ingen danske tjenester, der har den lige nu.'),
    h(
      'p',
      { className: 'source' },
      known && 'Kilde: JustWatch. ',
      outside(justwatch(title), 'Se den på JustWatch'),
    ),
  );
}

function whoIsIn(title, more) {
  const makers = [
    ['Instruktør', more.directors.join(', ')],
    ['Skabt af', more.creators.join(', ')],
  ].filter(([, names]) => names);
  const cast = more.cast.map((p) => h('li', {}, p.name, p.role && h('span', {}, ' som ' + p.role)));
  const hasOriginal = title.original && title.original !== title.title;
  return h(
    'section',
    {},
    (makers.length > 0 || cast.length > 0) && h('h3', {}, 'Hvem er med?'),
    makers.length > 0 && pairs(makers),
    cast.length > 0 && h('ul', { className: 'cast' }, cast),
    hasOriginal && h('p', { className: 'source' }, 'Originaltitel: ' + title.original),
    more.imdb && h('p', { className: 'source' }, outside(more.imdb, 'Se den på IMDb')),
  );
}

function pairs(rows) {
  const row = ([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
  return h('dl', {}, rows.map(row));
}

const outside = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
