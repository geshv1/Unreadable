/* ===== SITE SETTINGS: the only file you need to edit =====
   Both pages (the book page and the quiz) read these lines. */

// Gumroad product link, e.g. "https://geshv1.gumroad.com/l/unreadable".
// When filled in, every "Get the book" button opens the checkout in a pop-up on the page.
window.GUMROAD_URL = "";

// Checkout link: every "Get the book" button goes here (used while GUMROAD_URL is empty).
// Payhip product page for Unreadable.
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

// Brevo email list (free): one Brevo form per quiz type. Paste each form's share link
// (looks like https://xxxx.sibforms.com/serve/MUIF...). Each form adds people to that type's list,
// and a Brevo automation on that list emails them their full result.
// All four empty = the quiz result shows in full and the email box stays hidden.
// A type with its link filled in = most of that result is blurred until he enters his email.
// Setup steps: BREVO-SETUP.md
window.BREVO_FORMS = {
  ng: "https://26358cff.sibforms.com/serve/MUIFAI_EyMma61kdRN2XZggW8aZXwVrs8EenO_C7N0x3KI8MBgAkLx5_pmCPVGjNOSyrwsCUDigtQNgkC-7jrHdmG6-JGCXS0QX6ghvO-vjPKzcOd226lE5Z8LYF4ffV0IYAYOWskSgQuyoBmEu-e9g13ObR-OO-gdcysfxqTP240bzZCOTROBxt4mcI7IqRQTE8DLP-cMfv5qkcKw==",   // Nice Guy
  ot: "https://26358cff.sibforms.com/serve/MUIFABNq1rYWOl1xF-jL-vbUmew6_1pTga9OmC_lrYn4bhrAxLDtO16_LPp1TGu3HytCrwaPJE3z19wpHKUNnoWIrW8jme-3zm-0qsdiUN2BHu3D9T18jLrKIvB3zUD3Q7DjZstVAouYXkBCHKwvQMV-IXhhQ_i5miPDuzd2MWQ6xjWeZoGUSYgorxupFdYf07gSv4-CBP9VtRJqeQ==",   // Overthinker
  hh: "https://26358cff.sibforms.com/serve/MUIFAMvbEjFa1kSGVvfR5bxl2jY9ecWtaI2sX7NBcbx7wJbQ5bHLMpnSmWjyJVQJD7FSXx45p5btVC0RgVMrZOZi7GhNZtpFBlLh6_iCBLBWrfcxpiz50up1ejXxykeT8LjVEX9_0MIGMIFcYld0T-PWG4I9I7g4G_CuNRLcZAHhkl3JNv7DffIvvV_Jy0Iu-jSC05l5WZM49bexvw==",   // Hothead
  dr: "https://26358cff.sibforms.com/serve/MUIFANf0BAWsjUujU6II1SNf-xWy1kdKfjSglN6U7O89YXHcB0prdwVXB9krZxP4T-REuuag83vWXSID331VWtoO2qkfonOEbsGk4PlqlTEx3HtkX6LazQTxmJkYJm7QBBCXMAqrvpifrZibsvjfl5fwvTYWA4YTHq8Is6SwZ--XuDbrZfbCyZxah5Yt90bFlemw-DLwoG5yJDWBZQ=="    // Dreamer
};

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
