// Language switching for the explainer pages (the-science.html, the-making-of.html).
// The page itself is written in Chinese; I18N, defined in each page, holds the other languages by data-t key.
// The choice is stored under the same key as the game's own menu, so changing it in one place changes it everywhere.
(() => {
  const KEY = 'apexgp-lang', LANGS = { zh: 'zh-Hant', en: 'en', vi: 'vi' };
  const els = [...document.querySelectorAll('[data-t]')], pick = document.getElementById('langPick');
  const zh = { title: document.title }; for (const el of els) zh[el.dataset.t] = el.innerHTML;
  const read = () => {
    let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (LANGS[saved]) return saved;
    for (const l of navigator.languages || [navigator.language || '']) { const c = l.slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
    return 'en';
  };
  const show = lang => {
    const T = lang === 'zh' ? zh : I18N[lang];
    document.documentElement.lang = LANGS[lang]; document.title = T.title; pick.value = lang;
    for (const el of els) el.innerHTML = T[el.dataset.t] ?? zh[el.dataset.t];
  };
  pick.addEventListener('change', () => { try { localStorage.setItem(KEY, pick.value); } catch (e) {} show(pick.value); });
  addEventListener('storage', e => { if (e.key === KEY) show(read()); });        // changed in another open tab
  addEventListener('pageshow', e => { if (e.persisted) show(read()); });         // came back with the Back button
  show(read());
})();
