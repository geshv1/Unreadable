/* In-place page switching between the quiz (index.html), the book (book.html)
   and the four type pages (nice-guy.html, overthinker.html, hothead.html, dreamer.html).

   TikTok's in-app browser opens the bio link, but refuses to move on to any other page of the
   site ("Open this link in your browser"). So instead of navigating, a link between the two
   pages fetches the other page and swaps it in, and the address bar is updated with
   history.pushState. Back/forward work the same way. If anything fails, it falls back to a
   normal link. Each page marks itself with <html data-page="...">. */
(function(){
  var PAGES = { "index.html": 1, "book.html": 1,
    "nice-guy.html": 1, "overthinker.html": 1, "hothead.html": 1, "dreamer.html": 1 };
  var base = location.pathname.replace(/[^\/]*$/, "");      // e.g. /Unreadable/

  function fileOf(url){
    if (url.origin !== location.origin || url.pathname.indexOf(base) !== 0) return null;
    var f = url.pathname.slice(base.length) || "index.html";
    return PAGES[f] ? f : null;
  }
  function currentPage(){ return document.documentElement.getAttribute("data-page"); }

  function swap(url, file, push){
    return fetch(base + file, { cache: "no-cache" })
      .then(function(r){ if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function(html){
        if (push) history.pushState({ page: file }, "", url.href);
        window.scrollTo(0, 0);
        window.__swapIn = true;        // tells the new page it was swapped in, not reloaded
        document.open(); document.write(html); document.close();
        window.__swapIn = false;
      })
      .catch(function(){ location.href = url.href; });
  }

  document.addEventListener("click", function(e){
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || a.hasAttribute("download")) return;
    var url = new URL(a.href, location.href);
    var file = fileOf(url);
    if (!file) return;                                   // outside link (checkout, TikTok): leave it alone
    e.preventDefault();
    if (file === currentPage() && url.search === location.search) {
      // Same page, just a #jump. TikTok blocks even this as a "new page" on book.html,
      // so scroll by hand and update the address bar without navigating.
      var id = decodeURIComponent(url.hash.slice(1));
      var el = id ? document.getElementById(id) : null;
      if (url.hash !== location.hash) history.pushState({ page: file }, "", url.href);
      if (el) el.scrollIntoView(); else if (!id) window.scrollTo(0, 0);
      return;
    }
    swap(url, file, true);
  });

  window.addEventListener("popstate", function(){
    var url = new URL(location.href), file = fileOf(url);
    if (file && file !== currentPage()) swap(url, file, false);
    else toHash();                                         // back/forward between #jumps on the same page
  });

  // After a swap the browser doesn't jump to #book by itself
  function toHash(){
    if (!location.hash) return;
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) el.scrollIntoView();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", toHash);
  else toHash();
})();
