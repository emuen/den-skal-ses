/* Which Firebase project the list is stored in, and the relay that searches for titles. Neither is a secret: firestore.rules decides what anyone may do.
   If it is empty, the app only runs as a demo. */
window.DSS_CONFIG = { projectId: 'den-skal-ses', relay: 'https://den-skal-ses.emuen.workers.dev' };
