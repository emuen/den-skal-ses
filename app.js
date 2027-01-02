/* Where it starts: opens the family the link leads to, and decides which screen is shown. */
import { closeAllSheets } from './components/sheet.js';
import { demoFamily, demoMe } from './demo.js';
import { codeFrom, titleFrom } from './logic.js';
import { openAdd } from './screens/add.js';
import { openFamily } from './screens/family.js';
import { showList } from './screens/list.js';
import { openTitle } from './screens/title.js';
import * as welcome from './screens/welcome.js';
import { finishRemoving } from './state/changes.js';
import { recallMine } from './state/mine.js';
import { drawWith, isDemo, memory, redraw, session } from './state/session.js';
import { demo, firestore } from './store.js';
import { start } from './sync.js';

const LOOK_AGAIN = 60000; // milliseconds between looking for what others have said

drawWith(() => {
  session.family = session.sync && session.sync.family;
  if (!session.family || !session.entered) return;
  if (!session.family.members[session.me]) return welcome.askWhoYouAre();
  showList({ title: openTitle, add: openAdd, family: openFamily });
});

async function open() {
  if (isDemo) return enter('demo');
  if (!window.DSS_CONFIG.projectId) return welcome.showWithoutDatabase();
  const code = codeFrom(location.hash) || memory.get('code');
  if (!code) return welcome.showWithoutLink();
  welcome.showFetching();
  try {
    await enter(code);
  } catch (e) {
    welcome.showCouldNotOpen(e.kind, open);
  }
}

async function enter(code) {
  finishRemoving(); // in the list being left
  const { projectId, base } = window.DSS_CONFIG;
  const store = isDemo ? demo(demoFamily) : firestore(projectId, code, base);
  const sync = start(store, () => {
    if (session.sync === sync) redraw();
  });
  Object.assign(session, { code, store, sync, goTo: titleFrom(location.hash), type: '' });
  Object.assign(session, { family: null, strips: null, leaving: null, entered: false });
  recallMine();
  await sync.refresh();
  session.entered = true;
  if (isDemo) {
    session.me = demoMe;
  } else {
    memory.set('code', code);
    cleanAddress();
    session.me = memory.get('me');
  }
  redraw();
}

/* The code stays in the address, so a shortcut on the home screen opens the same family. */
const cleanAddress = () => history.replaceState(null, '', '#familie=' + session.code);

/* To one title when the list is open already. What is under way, such as a save or a "Fortryd", goes on undisturbed. */
async function goTo(id) {
  cleanAddress();
  closeAllSheets();
  await session.sync.refresh().catch(() => {}); // it may have been added a moment ago
  session.goTo = id;
  session.type = '';
  redraw();
}

function look() {
  if (document.hidden) return finishRemoving(); // while there still is time
  if (session.family && !isDemo) session.sync.refresh();
}
document.addEventListener('visibilitychange', look);
setInterval(() => {
  if (!document.hidden) look();
}, LOOK_AGAIN);

window.addEventListener('hashchange', () => {
  const code = codeFrom(location.hash);
  const title = titleFrom(location.hash);
  const toOrFromDemo = isDemo !== /^#demo/.test(location.hash) && !window.DSS_DEMO;
  if (toOrFromDemo) return location.reload();
  if (code && title && code === session.code && session.entered) goTo(title);
  else if (code && (code !== session.code || title)) open();
});

open();
