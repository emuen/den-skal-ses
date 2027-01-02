/* What you meet before the list: who are you, no link yet, or a link that doesn't work. */
import { mainButton } from '../components/button.js';
import { people } from '../components/people.js';
import { h, showOnPage } from '../element.js';
import { join, WHAT_WENT_WRONG } from '../state/changes.js';
import { become } from '../state/mine.js';
import { session } from '../state/session.js';

const welcome = (...content) =>
  showOnPage(h('main', { className: 'welcome' }, h('h1', {}, 'Den skal ses'), ...content));

/* The page is loaded afresh, because a family and the demo never share one. */
function wayToTheDemo() {
  const onclick = () => setTimeout(() => location.reload());
  const link = h('a', { href: '#demo', onclick }, 'Prøv den med en opdigtet familie');
  return h('p', { style: 'margin-top:20px' }, link);
}

export function askWhoYouAre() {
  if (document.getElementById('name')) return; // don't wipe what is being typed
  welcome(
    h('p', {}, 'Familiens liste over film og serier, der er værd at se. Hvem er du?'),
    people(session.family.members, session.me, { choose: become, join }),
  );
}

export function showWithoutLink() {
  welcome(
    h('p', {}, 'En fælles liste over film og serier, som familien anbefaler hinanden.'),
    h(
      'p',
      { style: 'margin-top:12px' },
      'Listen er kun for familien. Bed om linket, og åbn det her på telefonen.',
    ),
    wayToTheDemo(),
  );
}

export function showWithoutDatabase() {
  welcome(h('p', {}, 'Appen er ikke koblet til en database endnu.'), wayToTheDemo());
}

export const showFetching = () => welcome(h('p', {}, 'Henter listen …'));

export function showCouldNotOpen(why, tryAgain) {
  const wrongLink = why === 'missing' || why === 'refused';
  const text = wrongLink
    ? 'Linket passer ikke til nogen familie. Bed om det igen, og åbn hele linket.'
    : WHAT_WENT_WRONG.network;
  welcome(
    h('p', {}, text),
    mainButton('Prøv igen', { style: 'margin-top:20px', onclick: tryAgain }),
  );
}
