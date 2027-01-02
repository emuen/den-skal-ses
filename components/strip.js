/* Who wants to see it, stuck on the card. Stuck on once when it is new, not at every redraw. */
import { h } from '../element.js';

export const strip = (text, isNew) =>
  h('p', { className: 'strip' + (isNew ? ' fresh' : '') }, text);
