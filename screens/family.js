/* The family: invite others, get back what you have hidden, and say who you are. */
import { mainButton, ordinaryButton } from '../components/button.js';
import { people } from '../components/people.js';
import { sheet } from '../components/sheet.js';
import { h } from '../element.js';
import { join } from '../state/changes.js';
import { become, showAll } from '../state/mine.js';
import { session } from '../state/session.js';
import { invite } from '../state/share.js';

export function openFamily() {
  const close = () => opened.close();
  const whoAreYou = people(session.family.members, session.me, {
    choose: (id) => {
      become(id);
      close();
    },
    join: async (name) => {
      const joined = await join(name);
      if (joined) close();
      return joined;
    },
  });
  const content = h(
    'div',
    { className: 'stack' },
    h('p', {}, 'Alle med linket kan se listen og stemme. Del det kun med familien.'),
    mainButton('Inviter med link', { onclick: invite }),
    session.hidden.length > 0 && h('p', {}, showHidden(close)),
    h('h3', {}, 'Hvem er du?'),
    whoAreYou,
  );
  const opened = sheet('Familien', {}, content);
}

function showHidden(close) {
  const onclick = () => {
    close();
    showAll();
  };
  return ordinaryButton('Vis alt, du har skjult (' + session.hidden.length + ')', { onclick });
}
