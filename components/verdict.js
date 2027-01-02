/* The coloured top of a card: what the family thinks, and who gave which hats. */
import { h } from '../element.js';
import { FIVE, hat } from './hat.js';

function rating({ name, hats }) {
  return h(
    'li',
    {},
    name + ' ',
    h(
      'span',
      { className: 'hats', role: 'img', 'aria-label': hats + ' af 5 hatte' },
      FIVE.map((n) => hat(n <= hats)),
    ),
  );
}

export function verdictTop({ state, text, detail, ratings }) {
  return h(
    'div',
    { className: 'verdict ' + state },
    h('p', { className: 'say' }, text),
    detail && h('p', {}, detail),
    ratings.length > 0 && h('ul', { className: 'ratings' }, ratings.map(rating)),
  );
}
