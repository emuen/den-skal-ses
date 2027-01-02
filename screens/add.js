/* "Anbefal noget": find a film or a series and put it on the list. */
import { message } from '../components/message.js';
import { poster } from '../components/poster.js';
import { sheet } from '../components/sheet.js';
import { h } from '../element.js';
import { kindOf } from '../logic.js';
import { recommend } from '../state/changes.js';
import { show } from '../state/mine.js';
import { catalog, isDemo, now, redraw, session } from '../state/session.js';

const SEARCH = 'Søg efter en film eller serie';
const PAUSE = 250; // milliseconds without typing before it searches

export function openAdd() {
  const titles = catalog();
  const hits = h('ul', { className: 'hits' });
  const info = h(
    'p',
    { className: 'info', role: 'status' },
    isDemo ? 'I demoen kan du finde ti titler, fx Klaus eller Borgen.' : '',
  );
  const showHits = (found, text) => {
    hits.replaceChildren(...found.map((t) => hit(t, titles, () => opened.close())));
    info.textContent = text;
  };
  const field = searchField(searcher(titles, showHits));
  const opened = sheet('Anbefal noget', { tall: true }, field, info, hits);
  field.focus();
}

function searchField(search) {
  let timer;
  return h('input', {
    className: 'field',
    type: 'search',
    id: 'search',
    placeholder: SEARCH,
    'aria-label': SEARCH,
    autocomplete: 'off',
    enterKeyHint: 'search',
    oninput: (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => search(e.target.value.trim()), PAUSE);
    },
    onkeydown: (e) => {
      if (e.key === 'Enter') e.target.blur();
    },
  });
}

/* A new search stops the one before it, so an old answer never replaces a newer one. */
function searcher(titles, showHits) {
  let latest = new AbortController();
  return async (text) => {
    latest.abort();
    const mine = (latest = new AbortController());
    if (text.length < 2) return showHits([], '');
    const nothing = 'Ingen film eller serier hedder “' + text + '”. Prøv den originale titel.';
    try {
      const found = await titles.search(text, mine.signal);
      if (!mine.signal.aborted) showHits(found, found.length ? '' : nothing);
    } catch (e) {
      if (!mine.signal.aborted) showHits([], 'Søgningen virker ikke lige nu. Prøv igen om lidt.');
    }
  };
}

/* One title found, with the button that fits: new, already on the list, or on the list but hidden by you. */
function hit(title, titles, close) {
  const isOnList = session.family.titles.some((t) => t.id === title.id);
  const isHidden = isOnList && session.hidden.includes(title.id);
  const [text, label] = isHidden
    ? ['Vis igen', 'Vis ' + title.title + ' igen']
    : isOnList
      ? ['På listen', title.title + ' er på listen']
      : ['Tilføj', 'Tilføj ' + title.title];

  async function onclick() {
    button.disabled = true;
    if (isHidden) {
      close();
      return show(title.id);
    }
    const at = now();
    const failed = await recommend(at, await titles.complete(title));
    if (failed) {
      button.disabled = false;
      return;
    }
    close();
    showAdded(title);
  }
  const button = h(
    'button',
    { className: 'pick', disabled: isOnList && !isHidden, 'aria-label': label, onclick },
    text,
  );
  return h(
    'li',
    { className: 'hit' },
    poster(title, 'w92'),
    h(
      'div',
      {},
      h('h2', {}, title.title),
      h('p', {}, kindOf(title)),
      title.overview && h('p', {}, title.overview),
    ),
    button,
  );
}

/* The newest first and nothing filtered away, so the new one stands at the top. */
function showAdded(title) {
  session.type = '';
  session.sort = 'new';
  redraw();
  scrollTo(0, 0);
  message(title.title + ' er på listen.');
}
