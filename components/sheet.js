/* One sheet for everything that opens on top. It comes up from the bottom and goes the same four ways every time: the
   cross, a pull down in the handle or the title, a tap outside it, Escape. */
import { h } from '../element.js';
import { moveMessages } from './message.js';

const WAY_OUT = 220; // milliseconds: as long as .going takes in style.css
const FAR_ENOUGH = 0.3; // pulled this much of its height, it goes
const FAST_ENOUGH = 0.6; // or this fast, in pixels per millisecond
const STILL = 100; // milliseconds without moving: the finger has stopped, however fast it came

/* `tall` keeps the full height from the start, for content that arrives a little later, so the sheet doesn't jump. */
export function sheet(title, { tall }, ...content) {
  const close = () => slideOut(dialog);
  const top = h(
    'header',
    {},
    h('div', { className: 'grip', 'aria-hidden': 'true' }),
    h('button', { className: 'cross', 'aria-label': 'Luk', onclick: close }, '✕'),
    h('h2', {}, title),
  );
  const dialog = h(
    'dialog',
    { 'aria-label': title, className: tall ? 'tall' : '' },
    h('div', { className: 'sheet' }, top, h('div', { className: 'inside' }, ...content)),
  );
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    moveMessages(document.body);
    dialog.remove();
  });
  closesOutside(dialog, close);
  closesWhenPulled(dialog, top, close);
  document.body.append(dialog);
  dialog.showModal();
  moveMessages(dialog);
  return { close };
}

/* At once, without sliding, for when something else takes over the screen. */
export function closeAllSheets() {
  document.querySelectorAll('dialog').forEach((dialog) => dialog.close());
}

function slideOut(dialog) {
  if (dialog.classList.contains('going')) return;
  dialog.classList.add('going');
  dialog.style.transform = '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => dialog.close(), calm ? 0 : WAY_OUT);
}

/* Outside means both pressed and let go there, so marking text in a field can't close it. */
function closesOutside(dialog, close) {
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = e.target === dialog;
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && pressedOutside) close();
  });
}

function closesWhenPulled(dialog, handle, close) {
  let pull = null;
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || dialog.classList.contains('going')) return;
    pull = { id: e.pointerId, from: e.clientY, by: 0, last: e.clientY, at: e.timeStamp, speed: 0 };
    handle.setPointerCapture(e.pointerId);
    dialog.classList.add('pulled');
  });
  handle.addEventListener('pointermove', (e) => {
    if (!pull || e.pointerId !== pull.id) return;
    if (e.timeStamp > pull.at) pull.speed = (e.clientY - pull.last) / (e.timeStamp - pull.at);
    pull.last = e.clientY;
    pull.at = e.timeStamp;
    pull.by = Math.max(0, e.clientY - pull.from);
    dialog.style.transform = 'translateY(' + pull.by + 'px)';
  });
  const letGo = (e) => {
    if (!pull || e.pointerId !== pull.id) return;
    const far = pull.by > dialog.offsetHeight * FAR_ENOUGH;
    const flicked = pull.speed > FAST_ENOUGH && e.timeStamp - pull.at < STILL;
    pull = null;
    dialog.classList.remove('pulled');
    if (e.type === 'pointerup' && (far || flicked)) close();
    else dialog.style.transform = '';
  };
  handle.addEventListener('pointerup', letGo);
  handle.addEventListener('pointercancel', letGo);
}
