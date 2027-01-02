/* What only concerns whoever is holding this phone: who they are, what they have hidden and what they have been told. */
import { message } from '../components/message.js';
import { memory, redraw, session } from './session.js';

function rememberedList(name) {
  try {
    return JSON.parse(memory.get(name)) || [];
  } catch (e) {
    return [];
  }
}
export function recallMine() {
  session.hidden = rememberedList('hidden');
  session.told = rememberedList('told');
}

export function become(id) {
  session.me = id;
  memory.set('me', id);
  redraw();
}

/* Only whoever recommended a title can remove it. Everybody else can hide it, for themselves. */
function setHidden(ids) {
  memory.set('hidden', JSON.stringify(ids));
  session.hidden = ids;
  redraw();
}
export const show = (id) => setHidden(session.hidden.filter((x) => x !== id));
export const showAll = () => setHidden([]);
export function hide(title) {
  setHidden([...session.hidden, title.id]);
  message(title.title + ' er skjult, kun for dig.', 'Fortryd', () => show(title.id));
}

/* The answer to the one who recommended is shown until they have said OK to it, and never again. */
export function markTold(keys) {
  session.told = [...session.told, ...keys];
  memory.set('told', JSON.stringify(session.told));
  redraw();
}
