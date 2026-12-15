/* GESH STUDIO: the user's imported sounds, kept on the phone in IndexedDB (they're too big for localStorage).
   A record: {id, name, blob (the original file), edits, analysis, dur, t}. Nothing leaves the phone. */
(function () {
  "use strict";
  var DB = "gesh", STORE = "samples", dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("This browser can't store files."));
      var rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains(STORE)) rq.result.createObjectStore(STORE, { keyPath: "id" }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { dbp = null; rej(rq.error || new Error("storage")); };
    });
    return dbp;
  }
  function run(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, mode), st = tx.objectStore(STORE), out;
        var rq = fn(st); if (rq) rq.onsuccess = function () { out = rq.result; };
        tx.oncomplete = function () { res(out); };
        tx.onerror = tx.onabort = function () { rej(tx.error || new Error("storage")); };
      });
    });
  }
  function uid() { return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  window.Samples = {
    put: function (rec) { var r = {}, k; for (k in rec) r[k] = rec[k]; r.id = r.id || uid(); r.t = r.t || Date.now(); return run("readwrite", function (st) { return st.put(r); }).then(function () { return r.id; }); },
    get: function (id) { return run("readonly", function (st) { return st.get(id); }).then(function (r) { return r || null; }); },
    del: function (id) { return run("readwrite", function (st) { return st.delete(id); }); },
    list: function () { return run("readonly", function (st) { return st.getAll(); }).then(function (r) { return r || []; }); }
  };
})();
