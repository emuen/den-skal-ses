/* What this phone remembers between visits. Production and beta share an address, so each remembers under its own
   folder name. */
const folder = 'den-skal-ses:' + location.pathname.replace(/[^/]*$/, '');

export const phoneMemory = {
  get(name) {
    try {
      return localStorage.getItem(folder + name) || '';
    } catch (e) {
      return '';
    }
  },
  set(name, value) {
    try {
      localStorage.setItem(folder + name, value);
    } catch (e) {
      /* private browsing: asked again next time */
    }
  },
};

/* The demo remembers nothing. */
export const noMemory = { get: () => '', set: () => {} };
