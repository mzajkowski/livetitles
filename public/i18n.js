// Interface strings for the phone viewer.
// The language follows the subtitle language chosen on the presenter page; unknown languages fall back to English.
// To add a language: copy the `en` block, translate it, and use the 2-letter code as the key.
window.I18N = {
  en: {
    title: 'Live captions',
    waiting: 'Waiting for the speaker…',
    live: '↓ Live',
    smaller: 'Smaller text',
    bigger: 'Bigger text',
  },
  pl: {
    title: 'Napisy na żywo',
    waiting: 'Czekamy na prelegenta…',
    live: '↓ Na żywo',
    smaller: 'Mniejszy tekst',
    bigger: 'Większy tekst',
  },
  lt: {
    title: 'Tiesioginiai subtitrai',
    waiting: 'Laukiame pranešėjo…',
    live: '↓ Tiesiogiai',
    smaller: 'Mažesnis tekstas',
    bigger: 'Didesnis tekstas',
  },
};

window.i18n = function (lang) {
  const code = String(lang || navigator.language || 'en').toLowerCase().split('-')[0];
  const strings = window.I18N[code] || window.I18N.en;
  document.documentElement.lang = window.I18N[code] ? code : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = strings[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', strings[el.dataset.i18nLabel]); });
  return strings;
};
