/* What is open right now: which family, who is holding the phone and what they have chosen to see. */
import { demo as demoCatalogue, tmdb } from '../catalog.js';
import { demoCatalog } from '../demo.js';
import { noMemory, phoneMemory } from '../memory.js';

export const isDemo = /^#demo/.test(location.hash) || !!window.DSS_DEMO;
export const memory = isDemo ? noMemory : phoneMemory;

export const session = {
  store: null,
  sync: null,
  code: '',
  me: '',
  family: null,
  entered: false, // the list has been fetched and we know who is asking
  type: '', // only films, only series, or all
  sort: 'new',
  hidden: [], // titles this person has hidden on this phone
  told: [], // "vil se den" this person has been told about
  strips: null, // what the strips said at the last drawing, to see which are new
  leaving: null, // a title being removed, until "Fortryd" has run out
  goTo: '', // a title to go straight to
};

/* Who is holding the phone, and which list is open. Taken at the tap and used for everything the tap leads to, because a
   save may wait its turn and somebody else may have the phone by then. */
export const now = () => ({ person: session.me, store: session.store, sync: session.sync });

export const catalog = () =>
  isDemo ? demoCatalogue(demoCatalog) : tmdb(window.DSS_CONFIG.relay, session.code);

/* app.js decides what is drawn; everybody else only says that there is something new to draw. */
let draw = () => {};
export const redraw = () => draw();
export function drawWith(how) {
  draw = how;
}
