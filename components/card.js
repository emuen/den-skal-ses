/* One title on the list. What it shows and what happens at a tap comes from the screen; see design/system/components/Card. */
import { h } from '../element.js';
import { interest, kindOf, verdict } from '../logic.js';
import { answers } from './answers.js';
import { ordinaryButton, quietButton } from './button.js';
import { poster } from './poster.js';
import { strip } from './strip.js';
import { verdictTop } from './verdict.js';

/* `placesOf` finds the services that stream a title. `on` holds what the taps do: more, tell, remove, hide, answer. */
export function card(title, { members, me, stripIsNew, placesOf, on }) {
  const isMine = title.by === me;
  const wanted = interest(title, members, me);
  return h(
    'li',
    { className: 'card', id: title.id },
    verdictTop(verdict(title, members, me)),
    film(title, on.more),
    wanted && strip(wanted, stripIsNew),
    isMine
      ? tellTheFamily(title, on.tell)
      : answers(title, (title.votes || {})[me] || 0, on.answer),
    h(
      'div',
      { className: 'foot' },
      streamsOn(title, placesOf),
      isMine
        ? quietButton('Fjern', {
            'aria-label': 'Fjern ' + title.title + ' for alle',
            onclick: on.remove,
          })
        : quietButton('Skjul', {
            'aria-label': 'Skjul ' + title.title + ' for mig',
            onclick: on.hide,
          }),
    ),
  );
}

function film(title, onMore) {
  const more = {
    className: 'more',
    id: 'more-' + title.id,
    'aria-label': 'Mere om ' + title.title,
    onclick: onMore,
  };
  return h(
    'div',
    { className: 'film' },
    poster(title),
    h(
      'div',
      {},
      h('h2', {}, title.title),
      h('p', { className: 'facts' }, kindOf(title)),
      title.overview && h('p', { className: 'about' }, title.overview),
      h('button', more, 'Mere om ' + (title.type === 'tv' ? 'serien' : 'filmen')),
    ),
  );
}

function tellTheFamily(title, onTell) {
  const props = {
    id: 'tell-' + title.id,
    'aria-label': 'Fortæl familien om ' + title.title,
    onclick: onTell,
  };
  return h('div', { className: 'answers' }, ordinaryButton('Fortæl familien', props));
}

/* The first service that streams a title, in the corner of its card; all of them stand on the page about the title. Asked
   for when the card comes near the screen, and kept between redraws like the posters. Without an answer the corner is
   empty. */
const streams = new Map();
const nearTheScreen = new IntersectionObserver(
  (seen) =>
    seen
      .filter((x) => x.isIntersecting)
      .forEach((x) => {
        nearTheScreen.unobserve(x.target);
        x.target.fill();
      }),
  { rootMargin: '600px' },
);

function streamsOn(title, placesOf) {
  if (streams.has(title.id)) return streams.get(title.id);
  const line = h('p', { className: 'streams' });
  line.fill = async () => {
    try {
      const places = await placesOf(title);
      if (!places.length) return;
      line.textContent = 'Streames på ' + places[0] + (places.length > 1 ? ' m.fl.' : '');
    } catch (e) {
      streams.delete(title.id);
    }
  };
  streams.set(title.id, line);
  nearTheScreen.observe(line);
  return line;
}
