/* Keeps the list on the screen in step with the stored one. No screen here, so it can be tested on its own.
   What you see is always: the list as last stored + your own changes that are still being saved. So a change shows at
   once, and when it can't be saved it is gone again by itself, with or without a connection. */
"use strict";
(function (root) {
  function start(store, changed) {
    const waiting = [];              // your changes that are not saved yet, oldest first
    let stored = null;               // the list as last known to be stored
    let line = Promise.resolve();    // saves are sent one at a time, so the last tap is also the last one stored
    let round = 0;                   // goes up with every fetch and every change; a fetch from an older round is thrown away
    const sync = { family: null, offline: false, refresh, change };

    /* Draws only when there is something new to see. */
    function show(offline) {
      const next = waiting.reduce((family, apply) => apply(family), stored);
      if (offline === sync.offline && JSON.stringify(next) === JSON.stringify(sync.family)) return;
      sync.family = next;
      sync.offline = offline;
      changed();
    }

    async function refresh() {
      if (waiting.length) return;    // the last change fetches when it is done
      const mine = ++round;
      let fresh = null;
      try { fresh = await store.load(); }
      catch (e) { if (!stored) throw e; }
      if (mine !== round) return;
      if (fresh) stored = fresh;
      show(!fresh);
    }

    /* apply: what the change does to a family, without touching the one it is given. save: stores it.
       Returns what went wrong, or null. */
    async function change(apply, save) {
      waiting.push(apply);
      round++;
      show(sync.offline);
      const turn = line.then(save);
      line = turn.catch(() => {});
      let failed = null;
      try {
        await turn;
        stored = apply(stored);
      } catch (e) {
        failed = e.kind || 'network';
      }
      waiting.splice(waiting.indexOf(apply), 1);
      round++;
      show(sync.offline);
      await refresh();
      return failed;
    }
    return sync;
  }
  const api = { start };
  if (typeof module !== 'undefined') module.exports = api; else root.Sync = api;
})(this);
