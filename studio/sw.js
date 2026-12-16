/* Keeps GESH STUDIO's own files on the phone so the app opens without internet.
   Calls to Google's and Groq's AI are never cached (other sites are not touched).
   App files: network first, so updates show up. Bump VERSION when any app file changes.
   Dictionary files (data/*.json, ~4 MB): saved once in their own cache, used from the phone after that,
   and kept across app updates. Change ?v= in lexicon.js and DATA_FILES together to replace them.
   Real sounds (sounds/*) and the note-hearing model (vendor/*) are saved the same way the first time they're used;
   their URLs carry ?v=, so a new version is a new file. */
var VERSION = "gesh-v7";
var DATA = "gesh-data";
var FILES = ["./", "index.html", "style.css", "lexicon.js", "ai.js", "beats.js", "typebeat.js", "analyze.js", "audio.js", "samples.js", "scan.js", "sounds.js", "app.js", "sampler-ui.js", "remake.js", "remake-ui.js", "manifest.webmanifest", "data/CREDITS.md",
             "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
var DATA_FILES = ["data/en.json?v=1", "data/bg.json?v=1"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () {
    // try to save the dictionary too; if it fails, the app saves it later
    return caches.open(DATA).then(function (c) {
      return Promise.all(DATA_FILES.map(function (u) { return c.match(u).then(function (hit) { return hit || c.add(u); }); }));
    }).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== DATA; }).map(function (k) { return caches.delete(k); }));
  }).then(function () {
    // drop dictionary files from older versions
    return caches.open(DATA).then(function (c) {
      return c.keys().then(function (reqs) {
        return Promise.all(reqs.filter(function (r) {
          return /\/data\/[a-z]+\.json/.test(r.url) && !DATA_FILES.some(function (u) { return r.url.endsWith(u); });
        }).map(function (r) { return c.delete(r); }));
      });
    });
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (/\/data\/[a-z]+\.json$/.test(url.pathname) || /\/(sounds|vendor)\//.test(url.pathname)) {
    e.respondWith(caches.open(DATA).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok) c.put(req, res.clone());
          return res;
        }).catch(function () {
          return c.match(req, { ignoreSearch: true }).then(function (old) { return old || Response.error(); });
        });
      });
    }));
    return;
  }
  e.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match("index.html"); });
    })
  );
});
