/* Which Firebase project the list is stored in, and the relay that searches for titles. Neither is a secret: firestore.rules decides what anyone may do.
   Only the real site uses the family's list. Beta, lab and everything else use a project of their own, so nothing tried there can touch it.
   Without a project the app only runs as a demo. */
(function () {
  const real =
    location.hostname === 'emuen.github.io' &&
    /^\/den-skal-ses\/(index\.html)?$/.test(location.pathname);
  window.DSS_CONFIG = {
    projectId: real ? 'den-skal-ses' : 'den-skal-ses-beta',
    relay: 'https://den-skal-ses.emuen.workers.dev',
  };
})();
