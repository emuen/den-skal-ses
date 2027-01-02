/* Who are you? Everybody in the family to pick from, and a field for somebody new. `choose` gets who was tapped; `join`
   gets a new name and answers whether it was saved. */
import { h } from '../element.js';
import { mainButton } from './button.js';

function personButton([id, person], me, choose) {
  const props = { 'aria-pressed': String(id === me), onclick: () => choose(id) };
  return h('button', props, person.name);
}

export function people(members, me, { choose, join }) {
  const byName = Object.entries(members).sort((a, b) => a[1].name.localeCompare(b[1].name, 'da'));
  const field = h('input', {
    className: 'field',
    id: 'name',
    maxLength: 30,
    autocomplete: 'given-name',
  });
  const submit = mainButton('Det er mig', {});

  async function onsubmit(e) {
    e.preventDefault();
    const name = field.value.trim();
    if (!name) return;
    const known = byName.find(([, person]) => person.name.toLowerCase() === name.toLowerCase());
    if (known) return choose(known[0]);
    submit.disabled = true;
    if (!(await join(name))) submit.disabled = false;
  }

  return h(
    'div',
    {},
    h(
      'div',
      { className: 'people' },
      byName.map((person) => personButton(person, me, choose)),
    ),
    h(
      'form',
      { onsubmit },
      h(
        'label',
        { htmlFor: 'name' },
        byName.length ? 'Står du der ikke? Skriv dit navn' : 'Hvad hedder du?',
      ),
      field,
      submit,
    ),
  );
}
