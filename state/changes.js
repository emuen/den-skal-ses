/* Changing the family's list. It shows at once and is saved behind it; sync.js keeps the two in step. */
import { message, UNDO_TIME } from '../components/message.js';
import { newPerson, nextVote, RECOMMENDS, withVote } from '../logic.js';
import { become } from './mine.js';
import { now, redraw, session } from './session.js';

export const WHAT_WENT_WRONG = {
  network: 'Ingen forbindelse. Prøv igen om lidt.',
  refused: 'Det blev ikke gemt. Prøv igen.',
  missing: 'Den er lige blevet fjernet fra listen.',
  exists: 'Den er lige blevet tilføjet af en anden.',
};

/* Returns what went wrong, or null. */
async function change(at, apply, save) {
  const failed = await at.sync.change(apply, () => save(at.store));
  if (failed) whenSeen(() => message(WHAT_WENT_WRONG[failed] || WHAT_WENT_WRONG.network));
  return failed;
}
function whenSeen(tell) {
  if (!document.hidden) return tell();
  document.addEventListener('visibilitychange', tell, { once: true });
}

/* What each change does to a family, without touching the one it is given. */
const withTitles = (edit) => (family) => ({ ...family, titles: edit(family.titles) });
const adding = (title) =>
  withTitles((titles) => (titles.some((t) => t.id === title.id) ? titles : [...titles, title]));
const answering = (id, person, vote) =>
  withTitles((titles) => titles.map((t) => (t.id === id ? withVote(t, person, vote) : t)));
const removing = (id) => withTitles((titles) => titles.filter((t) => t.id !== id));
const joining = (id, name) => (family) => ({
  ...family,
  members: { ...family.members, [id]: { name } },
});

const answer = (at, id, vote) =>
  change(at, answering(id, at.person, vote), (store) => store.vote(id, at.person, vote));

/* Tapping the answer you already gave takes it back. */
export function giveAnswer(title, tapped) {
  const mine = (title.votes || {})[session.me] || 0;
  return answer(now(), title.id, nextVote(mine, tapped));
}

/* `at` is who tapped, from now(). Somebody else may have got there first: then this counts as recommending theirs. */
export async function recommend(at, title) {
  const votes = { [at.person]: RECOMMENDS };
  const full = { ...title, by: at.person, at: Date.now(), votes };
  const failed = await change(at, adding(full), (store) => store.add(full));
  return failed === 'exists' ? answer(at, title.id, RECOMMENDS) : failed;
}

/* Somebody new in the family, who is then the one holding the phone. Returns whether it was saved. */
export async function join(name) {
  const id = newPerson();
  const failed = await change(now(), joining(id, name), (store) => store.setMember(id, name));
  if (failed) return false;
  become(id);
  return true;
}

/* Only whoever put it on the list can take it off, for everybody. It leaves the screen at once but is not removed until
   "Fortryd" has run out, so undoing it can't lose what anybody has answered. Putting the phone away removes it at once;
   shutting the app completely before then leaves it on the list, which is the safe side to be wrong on. */
export function remove(title) {
  finishRemoving();
  const close = message(title.title + ' er fjernet for alle.', 'Fortryd', keepIt);
  const timer = setTimeout(finishRemoving, UNDO_TIME);
  session.leaving = { id: title.id, at: now(), close, timer };
  redraw();
}
function keepIt() {
  clearTimeout(session.leaving.timer);
  session.leaving = null;
  redraw();
}
export function finishRemoving() {
  if (!session.leaving) return;
  const { id, at, close, timer } = session.leaving;
  clearTimeout(timer);
  close();
  session.leaving = null;
  change(at, removing(id), (store) => store.remove(id));
}
