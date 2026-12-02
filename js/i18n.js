import fr from './strings-fr.js';
import en from './strings-en.js';

const dictionaries = { fr, en };
const KEY = 'lutin.v1.locale';

/** ?lang=en (to look at the other language), the saved choice, then the browser's language: French for a French
 * browser, English for any other (the same rule is in js/page-lang.js for the text pages). */
function pickLocale() {
  const asked = new URLSearchParams(globalThis.location?.search || '').get('lang');
  if (dictionaries[asked]) return asked;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (dictionaries[saved]) return saved;
  } catch {
    // no saved choice
  }
  const browser = String(globalThis.navigator?.languages?.[0] || globalThis.navigator?.language || 'fr').toLowerCase();
  return browser.startsWith('fr') ? 'fr' : 'en';
}

export const locale = pickLocale();
const current = dictionaries[locale];

/** Remember the other language and reload (the interface is built once, in one language). */
export function switchLocale() {
  try {
    localStorage.setItem(KEY, JSON.stringify(locale === 'en' ? 'fr' : 'en'));
  } catch {
    // not kept: the page reloads in the browser's language
  }
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  location.href = url.toString();
}

/** Translate a key, replacing {param} placeholders. Missing keys fall back to French, then to the key. */
export function t(key, params) {
  let s = current[key] ?? fr[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}
