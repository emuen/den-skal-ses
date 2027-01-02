/* A title's poster, or its name in slab type when there is none. */
import { poster as addressOf } from '../catalog.js';
import { h } from '../element.js';

const ON_CARDS = 'w185';
const kept = new Map(); // kept between redraws, so pictures don't blink when somebody votes

function printed(title) {
  const ink = [...title.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 3;
  return h('div', { className: 'poster blank ink' + ink, 'aria-hidden': 'true' }, title.title);
}

export function poster(title, size = ON_CARDS) {
  if (!title.poster) return printed(title);
  const key = size + title.poster;
  if (size === ON_CARDS && kept.has(key)) return kept.get(key);
  const picture = h('img', {
    className: 'poster',
    alt: '',
    loading: 'lazy',
    src: addressOf(title, size),
  });
  picture.addEventListener('error', () => {
    const instead = printed(title);
    kept.set(key, instead);
    picture.replaceWith(instead);
  });
  kept.set(key, picture);
  return picture;
}
