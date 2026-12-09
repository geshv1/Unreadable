/* ===== SITE SETTINGS: the only file you need to edit =====
   Both pages (the book page and the quiz) read these lines. */

// Gumroad product link, e.g. "https://geshv1.gumroad.com/l/unreadable".
// When filled in, every "Get the book" button opens the checkout in a pop-up on the page.
window.GUMROAD_URL = "";

// Checkout link: every "Get the book" button goes here (used while GUMROAD_URL is empty).
// Payhip product page (sales page) for Unreadable, so people see the offer before paying.
// Direct checkout instead: "https://payhip.com/buy?link=fPu7S"
window.BUY_URL = "https://payhip.com/b/fPu7S";

// Someone tapped "Get the book" inside TikTok/Instagram, then used the app's ••• → "Open in browser":
// the address carries ?buy=1, so in the real browser send them straight to the Payhip product page.
(function(){
  try {
    var inApp = /musical_ly|BytedanceWebview|TikTok|trill_|Instagram|FBAN|FBAV/i.test(navigator.userAgent);
    if (!inApp && window.BUY_URL && new URLSearchParams(location.search).get("buy") === "1") location.replace(window.BUY_URL);
  } catch (e) {}
})();

// Umami analytics (free): paste your Website ID from cloud.umami.is. Empty = analytics off.
window.UMAMI_ID = "";

// Contact form: the email address that receives collab offers and questions. Empty = the form says to DM on TikTok.
// The first message sends a one-time "Activate form" email from FormSubmit to this address: open it and confirm once.
window.CONTACT_EMAIL = "";

// Kit email list (free): paste your form ID from kit.com. Empty = the email box on the quiz result stays hidden.
window.KIT_FORM_ID = "";

/* ========================================================== */

// Load analytics only once an ID is filled in
(function(){
  if (!window.UMAMI_ID) return;
  var s = document.createElement("script");
  s.defer = true;
  s.src = "https://cloud.umami.is/script.js";
  s.setAttribute("data-website-id", window.UMAMI_ID);
  document.head.appendChild(s);
})();

// Record a funnel step (quiz started, quiz finished, email added...). Safe to call when analytics is off.
window.track = function(name, data){
  try { if (window.umami) window.umami.track(name, data); } catch (e) {}
};
