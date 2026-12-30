/* GODWIT GLOBAL — translations and language switching
   Languages: English, Arabic, Urdu, Malayalam.

   The table is no longer hardcoded here. index.php builds it from
   data/content.json and injects it as window.__SITE__.i18n, so editing text
   in the admin panel updates every language without touching this file.
   Each row is [en, ar, ur, ml]; the English string is the lookup key. */

const translations = (window.__SITE__ && window.__SITE__.i18n) || [];

/* ------------------------------------------------------------------
   Language switching
   ------------------------------------------------------------------ */

/* Column of `translations` that each language code maps to. */
const langIndex = { en: 0, ar: 1, ur: 2, ml: 3 };

const dictionary = new Map(translations.map(row => [row[0], row]));

let language = 'en';

/* Translate an English string. Unknown strings fall through unchanged. */
function tr(value) {
  return dictionary.get(value)?.[langIndex[language]] || value;
}

/* ISO 3166 codes for the destinations in `places` (js/site.js), in the same
   order. Schengen has no country code and is translated via the table. */
const countryCodes = (window.__SITE__ && window.__SITE__.countryCodes) || [];

/* Country name in the active language, via Intl.DisplayNames where possible. */
function localizedCountry(p) {
  if (language === 'en') return p[1];
  if (p[1] === 'Schengen') return tr('Schengen');
  const code = countryCodes[places.indexOf(p)];
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(code) || p[1];
  } catch {
    return p[1];
  }
}

/* Nodes and attributes discovered once at startup, re-translated on each
   language change. staticText entries keep their surrounding whitespace so
   the markup's own spacing is not collapsed. */
const staticText = [];   // [textNode, englishKey, leadingSpace, trailingSpace]
const staticAttrs = [];  // [element, attributeName, englishKey]

function initLanguage() {
  // Collect translatable text nodes, skipping regions that are either
  // re-rendered from JS or must not be translated.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      return n.parentElement.closest('script,style,.tagline,#destinations,#notice,#language')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });

  while (walker.nextNode()) {
    const n = walker.currentNode;
    const key = n.textContent.trim();
    if (dictionary.has(key)) {
      staticText.push([
        n,
        key,
        n.textContent.match(/^\s*/)[0],
        n.textContent.match(/\s*$/)[0],
      ]);
    }
  }

  // Collect translatable attributes.
  document.querySelectorAll('[aria-label],[placeholder]').forEach(el => {
    ['aria-label', 'placeholder'].forEach(attr => {
      const value = el.getAttribute(attr);
      if (dictionary.has(value)) staticAttrs.push([el, attr, value]);
    });
  });

  // Pin each service option's value to its English label, so translating the
  // visible text later does not lose the key we look up.
  document.querySelectorAll('#service option').forEach(el => {
    el.value = el.value;
  });

  const select = document.querySelector('#language');

  let saved = 'en';
  try {
    saved = localStorage.getItem('godwit-language') || 'en';
  } catch {}

  select.addEventListener('change', () => applyLanguage(select.value));
  applyLanguage(langIndex[saved] !== undefined ? saved : 'en');
}

function applyLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.documentElement.dir = ['ar', 'ur'].includes(next) ? 'rtl' : 'ltr';
  document.querySelector('#language').value = next;

  for (const [n, key, pre, post] of staticText) n.textContent = pre + tr(key) + post;
  for (const [el, attr, key] of staticAttrs) el.setAttribute(attr, tr(key));

  document.querySelectorAll('#service option').forEach(el => {
    el.textContent = tr(el.value || 'Choose a service');
  });

  try {
    localStorage.setItem('godwit-language', next);
  } catch {}

  // Destination cards are built in JS, so they need an explicit re-render.
  render();

  const notice = document.querySelector('#notice');
  if (notice?.textContent) {   // absent when the contact section is hidden
    notice.textContent = tr('Your email draft is ready to open. Please send it from your email app.');
  }
}
