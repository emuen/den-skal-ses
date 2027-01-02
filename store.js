/* Where the family's list lives. Firestore through its plain web address, no library. Every change names exactly the
   one thing it changes, so two people tapping at once can never wipe each other's votes. */
import { fields, plain, withVote } from './logic.js';

/* `kind` is 'missing', 'exists', 'refused' or 'network'. */
class Problem extends Error {
  constructor(kind) {
    super(kind);
    this.kind = kind;
  }
}

function firestore(projectId, code, base) {
  const doc =
    (base || 'https://firestore.googleapis.com') +
    '/v1/projects/' +
    projectId +
    '/databases/(default)/documents/families/' +
    code;
  async function call(method, url, data, tries) {
    let r;
    try {
      r = await fetch(url, {
        method,
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
        body: data && JSON.stringify({ fields: fields(data) }),
      });
    } catch (e) {
      throw new Problem('network');
    }
    if (r.ok) return r.json();
    const why = ((await r.json().catch(() => ({}))).error || {}).status;
    if (why === 'ABORTED' && !(tries > 4)) {
      // two people saved in the same instant: wait a moment and try again
      await new Promise((ok) => setTimeout(ok, 100 + Math.random() * 300));
      return call(method, url, data, (tries || 0) + 1);
    }
    throw new Problem(
      why === 'ABORTED'
        ? 'network'
        : { 404: 'missing', 409: 'exists', 403: 'refused', 400: 'refused' }[r.status] || 'network',
    );
  }
  async function patch(url, data, exists, mask) {
    try {
      return await call(
        'PATCH',
        url + '?currentDocument.exists=' + exists + (mask ? '&updateMask.fieldPaths=' + mask : ''),
        data,
      );
    } catch (e) {
      /* The rules may say no before anyone notices that it is there already, or gone: find out which it was. */
      if (e.kind !== 'refused') throw e;
      const there = await call('GET', url).then(
        () => true,
        (x) => {
          if (x.kind === 'missing') return false;
          throw x;
        },
      );
      throw there === exists ? e : new Problem(there ? 'exists' : 'missing');
    }
  }
  return {
    async load() {
      const family = plain((await call('GET', doc)).fields),
        titles = [];
      let page = '';
      do {
        const r = await call(
          'GET',
          doc + '/titles?pageSize=300' + (page && '&pageToken=' + encodeURIComponent(page)),
        );
        (r.documents || []).forEach((d) =>
          titles.push(
            Object.assign({ votes: {} }, plain(d.fields), { id: d.name.split('/').pop() }),
          ),
        );
        page = r.nextPageToken;
      } while (page);
      return { members: family.members || {}, titles };
    },
    setMember: (id, name) => patch(doc, { members: { [id]: { name } } }, true, 'members.' + id),
    add: (title) => {
      const t = Object.assign({}, title);
      delete t.id;
      return patch(doc + '/titles/' + title.id, t, false);
    },
    vote: (id, person, vote) =>
      patch(
        doc + '/titles/' + id,
        { votes: vote ? { [person]: vote } : {} },
        true,
        'votes.' + person,
      ),
    remove: (id) => call('DELETE', doc + '/titles/' + id),
  };
}

/* The demo: the same doors, but everything stays in this tab. */
function demo(start) {
  const s = structuredClone(start),
    find = (id) => {
      const t = s.titles.find((x) => x.id === id);
      if (!t) throw new Problem('missing');
      return t;
    };
  return {
    load: async () => structuredClone(s),
    setMember: async (id, name) => {
      s.members[id] = { name };
    },
    add: async (t) => {
      if (s.titles.some((x) => x.id === t.id)) throw new Problem('exists');
      s.titles.push(structuredClone(t));
    },
    vote: async (id, p, v) => {
      const t = find(id);
      t.votes = withVote(t, p, v).votes;
    },
    remove: async (id) => {
      s.titles = s.titles.filter((t) => t.id !== id);
    },
  };
}

export { firestore, demo, Problem };
