/* A short message at the bottom, perhaps with something to tap. Returns a function that closes it. */
import { h } from '../element.js';

export const UNDO_TIME = 7000;
const READING_TIME = 3500;

const place = () => document.getElementById('toast');

export function message(text, action, run) {
  const close = () => shown.remove();
  const tapped = () => {
    close();
    run();
  };
  const shown = h('div', {}, text, action && h('button', { onclick: tapped }, action));
  /* A sheet covers everything else, so the message has to be inside it. */
  moveMessages(document.querySelector('dialog[open]:not(.going)') || document.body);
  place().replaceChildren(shown);
  setTimeout(close, action ? UNDO_TIME : READING_TIME);
  return close;
}

/* A "Fortryd" already on the screen must stay within reach when a sheet opens or closes. */
export function moveMessages(into) {
  into.append(place());
}
