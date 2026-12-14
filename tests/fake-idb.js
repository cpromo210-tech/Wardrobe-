/* A small in-memory IndexedDB for the tests (jsdom has none).
   It covers what index.html uses: open with upgrade, object stores with a keyPath,
   readonly and readwrite transactions, put, delete and getAll.
   One FakeIDB object is shared across page loads, so a test can "reload" the app
   and see the same data, like a phone does. Set fail.put = true to make every write fail, or fail.corrupt = true to save a cut-off photo without an error. */
function FakeIDB() {
  const dbs = {};
  const fail = { put: false, open: false, corrupt: false };
  const later = fn => setTimeout(fn, 0);
  const clone = v => JSON.parse(JSON.stringify(v));

  function makeDB(name) {
    const data = dbs[name];
    return {
      name,
      createObjectStore(store, opts) { data.stores[store] = { keyPath: opts && opts.keyPath, rows: new Map() }; },
      transaction(store, mode) {
        const st = data.stores[store];
        if (!st) throw new Error('NotFoundError: ' + store);
        const work = new Map(st.rows);
        const tx = { oncomplete: null, onerror: null, onabort: null, error: null };
        let failed = false;
        const req = fn => { const r = { result: undefined, onsuccess: null, onerror: null }; later(() => { try { r.result = fn(); if (r.onsuccess) r.onsuccess({ target: r }); } catch (e) { failed = true; tx.error = e; } }); return r; };
        const os = {
          put(v) { if (mode !== 'readwrite') throw new Error('ReadOnlyError'); return req(() => { if (fail.put) throw new Error('QuotaExceededError'); const k = v[st.keyPath]; const c = clone(v); if (fail.corrupt && c.img) c.img = c.img.slice(0, 10); work.set(k, c); return k; }); },
          delete(k) { if (mode !== 'readwrite') throw new Error('ReadOnlyError'); return req(() => { work.delete(k); }); },
          get(k) { return req(() => (work.has(k) ? clone(work.get(k)) : undefined)); },
          getAll() { return req(() => [...work.values()].map(clone)); },
        };
        tx.objectStore = () => os;
        later(() => later(() => {
          if (failed) { if (tx.onerror) tx.onerror({ target: tx }); if (tx.onabort) tx.onabort({ target: tx }); return; }
          st.rows = work;
          if (tx.oncomplete) tx.oncomplete({ target: tx });
        }));
        return tx;
      },
      close() {},
    };
  }

  const api = {
    open(name, version) {
      const r = { result: null, error: null, onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null };
      later(() => {
        if (fail.open) { r.error = new Error('open failed'); if (r.onerror) r.onerror({ target: r }); return; }
        const isNew = !dbs[name] || dbs[name].version < (version || 1);
        if (!dbs[name]) dbs[name] = { version: 0, stores: {} };
        r.result = makeDB(name);
        if (isNew) { dbs[name].version = version || 1; if (r.onupgradeneeded) r.onupgradeneeded({ target: r }); }
        if (r.onsuccess) r.onsuccess({ target: r });
      });
      return r;
    },
  };
  return { api, fail, dump(db, store) { const s = dbs[db] && dbs[db].stores[store]; return s ? Object.fromEntries([...s.rows].map(([k, v]) => [k, v])) : {}; } };
}
module.exports = FakeIDB;
