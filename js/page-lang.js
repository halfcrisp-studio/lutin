// Language of the text pages (privacy, credits): the same rule as the app (js/i18n.js):
// ?lang=, then the saved choice, then the browser (French for a French browser, English
// for any other). The pages hold both languages side by side; css/page.css hides the
// one that is not shown. A classic script (not a module) so it runs before the first paint.
(function () {
  var LANGS = ['fr', 'en'];
  var lang = new URLSearchParams(location.search).get('lang');
  if (LANGS.indexOf(lang) < 0) {
    lang = null;
    try {
      var saved = JSON.parse(localStorage.getItem('lutin.v1.locale'));
      if (LANGS.indexOf(saved) >= 0) lang = saved;
    } catch (e) {}
  }
  if (!lang) {
    var browser = String((navigator.languages && navigator.languages[0]) || navigator.language || 'fr').toLowerCase();
    lang = browser.indexOf('fr') === 0 ? 'fr' : 'en';
  }
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-page-lang', lang);
  var title = document.querySelector('title');
  if (title && title.getAttribute('data-' + lang)) title.textContent = title.getAttribute('data-' + lang);
})();
