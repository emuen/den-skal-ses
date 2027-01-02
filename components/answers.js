/* What you can say about a title somebody else recommended. Seen it: one to five hats. Not seen it: "Vil se den", which
   is no longer offered to somebody who has: they have given hats, or recommend it too because they added it at the same
   moment as somebody else. */
import { h } from '../element.js';
import { hatsOf, hatted, RECOMMENDS, WANT } from '../logic.js';
import { ordinaryButton } from './button.js';
import { FIVE, hat } from './hat.js';

function hatButton(title, n, given, onAnswer) {
  const props = {
    id: 'hat' + n + '-' + title.id,
    'aria-label': n + (n === 1 ? ' hat' : ' hatte'),
    'aria-pressed': String(n === given),
    onclick: () => onAnswer(hatted(n)),
  };
  return h('button', props, hat(n <= given));
}

function wantButton(title, mine, onAnswer) {
  return ordinaryButton('Vil se den', {
    className: 'want',
    id: 'want-' + title.id,
    'aria-pressed': String(mine === WANT),
    onclick: () => onAnswer(WANT),
  });
}

export function answers(title, mine, onAnswer) {
  const given = hatsOf(mine);
  const seen = given > 0 || mine === RECOMMENDS;
  const question = given ? 'Du gav' : seen ? 'Giv hatte' : 'Set den?';
  return h(
    'div',
    { className: 'answers', role: 'group', 'aria-label': 'Hvad siger du til ' + title.title },
    h(
      'div',
      { className: 'rate' },
      h('span', {}, question),
      h(
        'div',
        { className: 'give' },
        FIVE.map((n) => hatButton(title, n, given, onAnswer)),
      ),
    ),
    !seen && wantButton(title, mine, onAnswer),
  );
}
