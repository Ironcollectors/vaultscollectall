/* VaultsCollectAll — site vitrine : langue FR/EN, adresse de contact, apparitions douces. */
(function () {
  // ——— Adresse de contact : à remplir à UN seul endroit (laisser vide tant qu'elle n'est pas choisie). ———
  var COURRIEL = 'vaultscollectors@gmail.com';

  var html = document.documentElement;
  html.classList.remove('sans-js');

  // ——— Langue ———
  function lire() { try { return localStorage.getItem('vca-langue'); } catch (e) { return null; } }
  function ecrire(v) { try { localStorage.setItem('vca-langue', v); } catch (e) { /* stockage indisponible */ } }
  var param = new URLSearchParams(location.search).get('lang');
  var langue = param === 'en' || param === 'fr' ? param : lire() || ((navigator.language || 'fr').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en');

  function appliquer(l) {
    langue = l;
    html.setAttribute('data-lang', l);
    html.setAttribute('lang', l === 'en' ? 'en' : 'fr-CA');
    var t = document.querySelector('meta[name="titre-' + l + '"]');
    if (t) document.title = t.getAttribute('content');
    document.querySelectorAll('.langue button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-l') === l ? 'true' : 'false');
    });
  }
  appliquer(langue);
  document.querySelectorAll('.langue button').forEach(function (b) {
    b.addEventListener('click', function () { appliquer(b.getAttribute('data-l')); ecrire(langue); });
  });

  // ——— Contact ———
  document.querySelectorAll('[data-courriel]').forEach(function (el) {
    if (!COURRIEL) return; // le texte « adresse à venir » reste affiché
    var a = document.createElement('a');
    a.href = 'mailto:' + COURRIEL;
    a.textContent = COURRIEL;
    el.replaceWith(a);
  });

  // ——— Année du pied de page ———
  document.querySelectorAll('[data-annee]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  // ——— Apparitions douces ———
  var elements = document.querySelectorAll('.apparait');
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit || !('IntersectionObserver' in window)) {
    elements.forEach(function (el) { el.classList.add('vu'); });
  } else {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    elements.forEach(function (el) { obs.observe(el); });
  }
})();
