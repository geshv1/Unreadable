/* GESH STUDIO: long-text helpers that work without internet.
   Scan.keywords(text, lang, max) -> strongest words (repeated, longer, not filler words)
   Scan.segments(text, words)     -> the text cut into pieces, key words marked (for highlighting) */
(function (root) {
  "use strict";
  var MAX = 5000;
  var WORD = /[\p{L}\p{M}][\p{L}\p{M}'’\-]*/gu;
  var FILL = {
    en: "a about above after again against all am an and any are aren't as at be because been before being below between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd you'll you're you've your yours yourself yourselves like just got get gonna wanna yeah oh ain't im ive dont cant wont thats youre also even still really much many every one two now then yet back know way go going come make made said say says will shall may might must thing things",
    bg: "а аз ако ала бе без би бил била били било близо бъдат бъде бяха бях в вас ваш ваша вашата вашето вашите вече взема ви вие вие все всеки всички всичко всяка във въпреки върху г ги го да дали два две двама двамата две до добре докато докога дори досега доста друг друга други е едва един една еднаква еднакви еднакъв едно ето за зад заедно заради засега затова защо защото и из или им има имат иска й каза как каква какво както какъв като кога когато което които кой който колко която къде където към ли м ме между мен ми мнозина мога могат може моля момента му н на над назад най направи напред например нас не него нея ни ние никой нито нищо но някои някой няколко няма обаче около освен особено от отгоре отново още пак по повече повечето под поне поради после почти прави пред преди през при пък първата първи първо пъти с са сам само се сега си скоро след следващ сме според сред срещу сте съм със също т тази така такива такъв там твой те тези ти то това тогава този той толкова точно три трябва тук тъй тя тях у утре ч че често чрез ще щом я як"
  };
  var STOP = {};
  Object.keys(FILL).forEach(function (l) { STOP[l] = {}; FILL[l].split(" ").forEach(function (w) { STOP[l][w] = 1; }); });

  function lang(text) { var c = (String(text).match(/[Ѐ-ӿ]/g) || []).length, l = (String(text).match(/[a-z]/gi) || []).length; return c > l ? "bg" : "en"; }
  function clean(w) { return w.toLowerCase().replace(/^['’\-]+|['’\-]+$/g, "").replace(/’/g, "'"); }
  function filler(w) { return STOP.en[w] || STOP.bg[w]; }

  function keywords(text, lg, max) {
    text = String(text || "").slice(0, MAX); max = max || 15;
    var found = {}, order = 0, m;
    WORD.lastIndex = 0;
    while ((m = WORD.exec(text))) {
      var w = clean(m[0]);
      if (w.length < 3 || filler(w) || /^\d/.test(w)) continue;
      if (!found[w]) found[w] = { word: w, count: 0, first: order++ };
      found[w].count++;
    }
    return Object.keys(found).map(function (k) { var f = found[k]; f.score = f.count * 2 + Math.min(f.word.length, 10) / 3; return f; })
      .sort(function (a, b) { return (b.score - a.score) || (a.first - b.first); })
      .slice(0, max).map(function (f) { return { word: f.word, count: f.count }; });
  }

  // pieces of the text in order; a piece that is one of the words has key = that word in lowercase
  function segments(text, words) {
    text = String(text || "");
    var want = {}; (words || []).forEach(function (w) { want[clean(String(w))] = 1; });
    var out = [], last = 0, m;
    function plain(to) { if (to > last) { var p = out[out.length - 1]; if (p && !p.key) p.t += text.slice(last, to); else out.push({ t: text.slice(last, to), key: null }); } }
    WORD.lastIndex = 0;
    while ((m = WORD.exec(text))) {
      var w = clean(m[0]);
      if (!want[w]) continue;
      // keep punctuation stuck to the word outside the mark ("chains," -> "chains" + ",")
      var start = m.index + m[0].search(/[\p{L}\p{M}]/u), core = m[0].replace(/['’\-]+$/, ""), end = m.index + core.length;
      plain(start); out.push({ t: text.slice(start, end), key: w }); last = end;
    }
    plain(text.length);
    return out;
  }

  var api = { keywords: keywords, segments: segments, lang: lang, MAX: MAX };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.Scan = api;
})(this);
