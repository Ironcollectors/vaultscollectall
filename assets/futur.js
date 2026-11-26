/* VaultsCollectAll — effets du site : porte de coffre, particules dorées, inclinaison holographique,
   iPhone 3D au défilement, ticker, compteurs, transitions. Aucun effet n'est nécessaire pour lire le site. */
(function () {
  'use strict';
  var html = document.documentElement;
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduit = mq('(prefers-reduced-motion: reduce)');
  var conn = navigator.connection || {};
  var leger = reduit || !!conn.saveData || (navigator.deviceMemory || 8) <= 2;
  var tactile = mq('(pointer: coarse)');
  var scriptSrc = (document.currentScript && document.currentScript.src) || location.href;
  var VCA = window.VCA = window.VCA || { progres: 0, tilt: { x: 0, y: 0 }, cinemaVisible: false };
  var cinema = function () { return html.classList.contains('cinema'); };
  if (reduit) html.classList.add('reduit');
  if (leger) html.classList.add('leger');

  // ——— Porte de coffre-fort à l'arrivée (une fois par visite) ———
  var intro = document.querySelector('.porte-intro');
  var finie = false;
  function finIntro() {
    if (finie) return; finie = true;
    try { sessionStorage.setItem('vca-intro', '1'); } catch (e) { /* stockage indisponible */ }
    html.classList.add('pret');
    if (!intro) { html.classList.remove('avec-intro'); return; }
    if (!html.classList.contains('avec-intro')) { intro.remove(); return; }
    intro.classList.add('fini');
    setTimeout(function () { html.classList.remove('avec-intro'); if (intro.parentNode) intro.parentNode.removeChild(intro); }, 700);
  }
  if (intro && html.classList.contains('avec-intro')) {
    setTimeout(function () { intro.classList.add('deverrouille'); }, 250);
    setTimeout(function () { intro.classList.add('ouverte'); }, 1200);
    setTimeout(finIntro, 2050);
    intro.addEventListener('click', finIntro);
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finIntro(); });
  } else {
    finIntro();
  }

  // ——— Barre de progression ———
  var barre = document.querySelector('.progression');
  var tickP = false;
  var herosGrille = document.querySelector('.heros-grille');
  function majProgression() {
    tickP = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    if (barre) barre.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    if (herosGrille && !reduit && !cinema()) {
      // La sortie commence quand le bas du héros atteint le bas de l'écran (héros plus haut que l'écran sur mobile).
      var heros = herosGrille.parentNode;
      var debut = Math.max(0, heros.offsetTop + heros.offsetHeight - innerHeight);
      var k = Math.min(1, Math.max(0, (scrollY - debut) / (innerHeight * 0.9)));
      herosGrille.style.transform = k ? 'translateY(' + (k * 90).toFixed(1) + 'px) scale(' + (1 - k * 0.07).toFixed(4) + ')' : '';
      herosGrille.style.opacity = k ? (1 - k * 0.85).toFixed(3) : '';
    }
  }
  addEventListener('scroll', function () { if (!tickP) { tickP = true; requestAnimationFrame(majProgression); } }, { passive: true });

  // ——— Particules dorées ———
  (function () {
    var c = document.getElementById('particules');
    if (!c) return;
    if (leger || !c.getContext) { c.remove(); return; }
    var ctx = c.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w, h, P = [], n = tactile ? 26 : 64, mx = 0, my = 0, actif = true;
    function taille() { w = c.width = Math.round(innerWidth * dpr); h = c.height = Math.round(innerHeight * dpr); }
    taille(); addEventListener('resize', taille);
    for (var i = 0; i < n; i++) {
      P.push({ x: Math.random() * w, y: Math.random() * h, r: (0.6 + Math.random() * 1.9) * dpr, v: (0.12 + Math.random() * 0.4) * dpr, a: Math.random() * 6.28, s: 0.008 + Math.random() * 0.02, o: 0.25 + Math.random() * 0.55 });
    }
    addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    document.addEventListener('visibilitychange', function () { var avant = actif; actif = !document.hidden; if (actif && !avant) requestAnimationFrame(boucle); });
    var t0 = 0, frames = 0;
    function boucle(t) {
      if (!actif || !c.isConnected) return;
      // Pendant que la scène 3D occupe l'écran, ces particules seraient cachées : on ne dessine rien.
      if (VCA.cinemaVisible && html.classList.contains('scene-prete')) { ctx.clearRect(0, 0, w, h); t0 = 0; requestAnimationFrame(boucle); return; }
      if (!t0 || html.classList.contains('avec-intro')) { t0 = t; frames = 0; }
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        p.y -= p.v; p.a += p.s;
        if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
        var x = p.x + Math.sin(p.a) * 9 * dpr + mx * p.r * 14, y = p.y + my * p.r * 14;
        var o = p.o * (0.55 + 0.45 * Math.sin(p.a * 2));
        if (p.r > 1.8 * dpr) { ctx.fillStyle = 'rgba(245,197,66,' + (o * 0.18) + ')'; ctx.beginPath(); ctx.arc(x, y, p.r * 3.2, 0, 6.283); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,225,140,' + o + ')'; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
      }
      // Appareil trop lent : on arrête les particules et on passe en mode léger.
      if (++frames === 90 && (t - t0) / 90 > 26 && !cinema()) { c.remove(); html.classList.add('leger'); return; }
      requestAnimationFrame(boucle);
    }
    requestAnimationFrame(boucle);
  })();

  // ——— Cartes holographiques : souris ou inclinaison du téléphone ———
  function initCartes() {
    var zone = document.querySelector('[data-inclinaison]');
    if (!zone || reduit) return;
    var cible = { x: 0, y: 0 }, cur = { x: 0, y: 0 }, raf = 0;
    function anim() {
      cur.x += (cible.x - cur.x) * 0.1; cur.y += (cible.y - cur.y) * 0.1;
      zone.style.setProperty('--ix', cur.x.toFixed(3)); zone.style.setProperty('--iy', cur.y.toFixed(3));
      raf = (Math.abs(cible.x - cur.x) > 0.002 || Math.abs(cible.y - cur.y) > 0.002) ? requestAnimationFrame(anim) : 0;
    }
    function viser(x, y) { cible.x = Math.max(-1, Math.min(1, x)); cible.y = Math.max(-1, Math.min(1, y)); if (!raf) raf = requestAnimationFrame(anim); }
    if (!tactile) {
      addEventListener('pointermove', function (e) { viser(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
      return;
    }
    // Téléphone : balancement automatique jusqu'à ce que l'inclinaison réponde.
    zone.classList.add('auto');
    function orientation(e) {
      if (e.gamma == null) return;
      zone.classList.remove('auto');
      viser(e.gamma / 28, (e.beta - 40) / 28);
    }
    var DOE = window.DeviceOrientationEvent;
    if (!DOE) return;
    if (typeof DOE.requestPermission === 'function') {
      var aide = document.querySelector('.aide-inclinaison');
      if (aide) aide.hidden = false;
      zone.addEventListener('click', function () {
        DOE.requestPermission().then(function (r) { if (r === 'granted') { addEventListener('deviceorientation', orientation); if (aide) aide.hidden = true; } }).catch(function () {});
      }, { once: true });
    } else {
      addEventListener('deviceorientation', orientation);
    }
  }
  if (!cinema()) initCartes();

  // ——— Projecteur sur le verre givré ———
  if (!tactile) {
    document.querySelectorAll('.verre').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left) + 'px'); el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
    });
  }

  // ——— Titres mot à mot ———
  document.querySelectorAll('.titre-cine').forEach(function (titre) {
    var i = 0;
    (function marcher(noeud) {
      Array.prototype.slice.call(noeud.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
            var s = document.createElement('span'); s.className = 'mot'; s.style.setProperty('--i', i++); s.textContent = t; frag.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') {
          if (c.hasAttribute('lang')) i = 0;
          marcher(c);
        }
      });
    })(titre);
  });

  // ——— Apparitions (sections cinématiques, titres, compteurs) ———
  function compter(el) {
    var fin = parseFloat(el.getAttribute('data-compte'));
    var suffixe = el.getAttribute('data-suffixe') || '';
    if (reduit) { el.textContent = fin + suffixe; return; }
    var debut = performance.now(), duree = 1600;
    (function pas(t) {
      var k = Math.min(1, (t - debut) / duree); k = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(fin * k) + suffixe;
      if (k < 1) requestAnimationFrame(pas);
    })(debut);
  }
  var cibles = document.querySelectorAll('.cine, .titre-cine, .apparait, [data-compte]');
  if (!('IntersectionObserver' in window)) {
    cibles.forEach(function (el) { el.classList.add('vu'); });
  } else {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('vu');
        if (e.target.hasAttribute('data-compte')) compter(e.target);
        obs.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    cibles.forEach(function (el) {
      if (el.hasAttribute('data-compte') && !reduit) el.textContent = '0' + (el.getAttribute('data-suffixe') || '');
      obs.observe(el);
    });
  }

  // ——— Ticker : un chiffre s'illumine de temps en temps ———
  if (!reduit) {
    var tks = document.querySelectorAll('.ticker-groupe:first-child .tk');
    if (tks.length) setInterval(function () {
      var el = tks[Math.floor(Math.random() * tks.length)];
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    }, 1600);
  }

  // ——— Histoire : l'iPhone 3D tourne au défilement et change d'écran ———
  (function () {
    var s = document.querySelector('.histoire');
    if (!s) return;
    var tel = s.querySelector('.iphone3d');
    var etapes = s.querySelectorAll('.etape'), ecrans = s.querySelectorAll('.ecran3d');
    var jauge = s.querySelector('.histoire-barre i');
    var n = etapes.length, courant = 0, tick = false;
    var angles = [-18, 16, -14, 12];
    function lisse(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function maj() {
      tick = false;
      var total = s.offsetHeight - innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -s.getBoundingClientRect().top / total)) : 0;
      var pos = p * n;
      var k = Math.min(n - 1, Math.floor(pos));
      var f = pos - k;
      // Changement d'écran au milieu du tour, quand le dos du téléphone est visible.
      var idx = Math.min(n - 1, Math.floor(pos + 0.15));
      if (idx !== courant) {
        courant = idx;
        for (var i = 0; i < n; i++) { etapes[i].classList.toggle('actif', i === idx); ecrans[i].classList.toggle('actif', i === idx); }
      }
      if (jauge) jauge.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      if (reduit || !tel) return;
      var entree = 1 - Math.pow(1 - Math.min(1, p / 0.1), 3);
      var tour = k < n - 1 ? lisse((f - 0.7) / 0.3) : 0;
      var a0 = angles[k], a1 = angles[Math.min(n - 1, k + 1)];
      var ry = -200 * (1 - entree) + a0 + (a1 - a0) * tour + 360 * tour;
      var rx = 5 + 4 * Math.sin(p * Math.PI * 3);
      tel.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(maj); } }, { passive: true });
    addEventListener('resize', maj);
    maj();
  })();

  // ——— Cinéma 3D : le défilement pilote le film, la scène WebGL se charge après le texte ———
  function lisse(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function planB() {
    html.classList.remove('cinema', 'scene-prete');
    var sec = document.querySelector('.heros');
    if (sec) { sec.querySelectorAll('.heros-grille, .chapitre').forEach(function (el) { el.removeAttribute('style'); }); }
    initCartes();
  }
  (function () {
    if (!cinema()) return;
    var sec = document.querySelector('.heros');
    if (!sec) return;
    var grille = sec.querySelector('.heros-grille');
    var chapitres = Array.prototype.slice.call(sec.querySelectorAll('.chapitre'));
    var jauge = sec.querySelector('.cinema-jauge i');
    var voile = sec.querySelector('.cinema-voile');
    var indice = sec.querySelector('.cinema-indice');
    var cadre = sec.querySelector('.cinema-affiche .porte-cadre');
    var porte = cadre && cadre.querySelector('.porte');
    var volant = cadre && cadre.querySelector('.volant');
    var tick = false;
    function maj() {
      tick = false;
      if (!cinema()) return;
      var total = sec.offsetHeight - innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / total)) : 0;
      VCA.progres = p;
      var o0 = 1 - lisse(0.045, 0.1, p);
      grille.style.opacity = o0.toFixed(3);
      grille.style.visibility = o0 < 0.01 ? 'hidden' : '';
      grille.style.setProperty('--sortie', ((1 - o0) * 60).toFixed(1) + 'px');
      if (voile) voile.style.setProperty('--voile0', o0.toFixed(3));
      chapitres.forEach(function (c) {
        var a = parseFloat(c.getAttribute('data-debut')), b = parseFloat(c.getAttribute('data-fin'));
        var o = lisse(a, a + 0.05, p) * (b >= 1 ? 1 : 1 - lisse(b - 0.05, b, p));
        c.style.opacity = o.toFixed(3);
        c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        c.style.setProperty('--d', ((1 - o) * (p < a + 0.05 ? 40 : -40)).toFixed(1) + 'px');
        c.classList.toggle('actif', o > 0.5);
      });
      if (jauge) jauge.style.transform = 'scaleY(' + p.toFixed(4) + ')';
      if (indice) indice.style.opacity = (1 - lisse(0.01, 0.05, p)).toFixed(3);
      majIndication();
      // Affiche de secours (porte CSS) tant que la 3D n'est pas prête
      if (porte && !html.classList.contains('scene-prete')) {
        volant.style.transform = 'rotate(' + (-lisse(0.08, 0.26, p) * 900).toFixed(1) + 'deg)';
        cadre.style.setProperty('--retrait', lisse(0.12, 0.26, p).toFixed(3));
        porte.style.transform = 'rotateY(' + (-lisse(0.27, 0.47, p) * 110).toFixed(1) + 'deg)';
        cadre.style.opacity = (1 - lisse(0.45, 0.6, p)).toFixed(3);
      }
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(maj); } }, { passive: true });
    addEventListener('resize', maj);
    maj();

    // Geste : souris (ordinateur) ou gyroscope (téléphone)
    addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      VCA.tilt.x = e.clientX / innerWidth * 2 - 1; VCA.tilt.y = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
    function orientation(e) {
      if (e.gamma == null) return;
      VCA.tilt.x = Math.max(-1, Math.min(1, e.gamma / 25));
      VCA.tilt.y = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    }
    var DOE = window.DeviceOrientationEvent;
    var bouton = sec.querySelector('.btn-gyro');
    if (DOE && tactile) {
      if (typeof DOE.requestPermission === 'function') {
        if (bouton) bouton.hidden = false;
        var accorde = false;
        var demander = function () {
          if (accorde) return;
          DOE.requestPermission().then(function (r) {
            if (r === 'granted') { accorde = true; addEventListener('deviceorientation', orientation); if (bouton) bouton.hidden = true; }
          }).catch(function () {});
        };
        if (bouton) bouton.addEventListener('click', demander);
        sec.querySelector('.heros-collant').addEventListener('click', demander);
      } else {
        addEventListener('deviceorientation', orientation);
      }
    }

    // ——— Ouverture au toucher : séquence de coffre-fort jouée automatiquement ———
    // Elle fait défiler la page elle-même, donc c'est exactement la même séquence qu'au défilement
    // (volant, tiges, déclic et lueur, porte lourde, entrée dans le couloir), au rythme d'un film.
    var scene3d = null, lecture = null;
    var collant = sec.querySelector('.heros-collant');
    var boutonOuvrir = sec.querySelector('.ouvrir-coffre');
    function sinus(x) { return 0.5 - 0.5 * Math.cos(Math.PI * x); }
    function cubique(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    var PHASES = [
      { p: 0.27, d: 2800, e: sinus },   // le volant tourne, les tiges rentrent, déclic et lueur
      { p: 0.47, d: 3300, e: cubique }, // la lourde porte pivote sur ses gonds
      { p: 0.72, d: 3300, e: sinus },   // la caméra entre jusqu'au couloir des cartes
    ];
    function allerA(p) {
      var haut = sec.getBoundingClientRect().top + scrollY;
      scrollTo(0, Math.round(haut + p * (sec.offsetHeight - innerHeight)));
    }
    function arreterLecture() {
      if (!lecture) return;
      lecture = null;
      html.style.scrollBehavior = '';
      html.classList.remove('ouverture-en-cours');
      majIndication();
    }
    function jouerOuverture() {
      if (lecture || !cinema() || VCA.progres >= 0.7) return;
      var debut = VCA.progres, segments = [];
      PHASES.forEach(function (ph, i) {
        var a = i === 0 ? 0 : PHASES[i - 1].p;
        if (ph.p <= debut) return;
        var de = Math.max(a, debut);
        segments.push({ de: de, a: ph.p, d: ph.d * (ph.p - de) / (ph.p - a), e: ph.e });
      });
      if (!segments.length) return;
      html.style.scrollBehavior = 'auto';
      html.classList.add('ouverture-en-cours');
      majIndication();
      var jeton = lecture = {}, i = 0, t0 = performance.now();
      (function pas(maintenant) {
        if (lecture !== jeton) return;
        var seg = segments[i], k = Math.min(1, (maintenant - t0) / seg.d);
        allerA(seg.de + (seg.a - seg.de) * seg.e(k));
        if (k >= 1) { i++; t0 = maintenant; if (i >= segments.length) { arreterLecture(); return; } }
        requestAnimationFrame(pas);
      })(t0);
    }
    // Le visiteur reprend la main (molette, doigt, clavier) : la séquence s'arrête là où elle est.
    addEventListener('wheel', arreterLecture, { passive: true });
    addEventListener('touchstart', function (e) { if (!e.target.closest || !e.target.closest('.ouvrir-coffre')) arreterLecture(); }, { passive: true });
    addEventListener('keydown', function (e) { if (/^(Arrow|Page|Home|End| )/.test(e.key) || e.key === ' ') arreterLecture(); });
    function surPorte(x, y) {
      if (scene3d && html.classList.contains('scene-prete')) return scene3d.toucher(x, y);
      if (!cadre) return false;
      var r = cadre.getBoundingClientRect();
      return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < r.width / 2;
    }
    // Vitrines du coffre : chacune mène à une section (gradées → Coffre, scellées → Boutique, etc.)
    var bulle = sec.querySelector('.bulle-vitrine');
    function vitrineSous(x, y) { return scene3d && html.classList.contains('scene-prete') && VCA.progres > 0.45 ? scene3d.vitrine(x, y) : null; }
    function allerSection(id) {
      var cible = document.getElementById(id);
      if (!cible) return;
      arreterLecture();
      cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function montrerBulle(id, x, y) {
      if (!bulle) return;
      if (!id) { bulle.classList.remove('visible'); return; }
      var r = collant.getBoundingClientRect();
      Array.prototype.forEach.call(bulle.children, function (s) { s.classList.toggle('actif', s.getAttribute('data-vitrine') === id); });
      bulle.style.left = (x - r.left) + 'px'; bulle.style.top = (y - r.top) + 'px';
      bulle.classList.add('visible');
    }
    collant.addEventListener('click', function (e) {
      if (e.target.closest('a, button, input, select, textarea')) return;
      if (VCA.progres < 0.08 && surPorte(e.clientX, e.clientY)) { jouerOuverture(); return; }
      var id = vitrineSous(e.clientX, e.clientY);
      if (id) allerSection(id);
    });
    if (boutonOuvrir) boutonOuvrir.addEventListener('click', jouerOuverture);
    if (!tactile) {
      var survol = false;
      collant.addEventListener('pointerleave', function () { montrerBulle(null); if (scene3d) scene3d.survoler(null); });
      collant.addEventListener('pointermove', function (e) {
        if (survol) return; survol = true;
        requestAnimationFrame(function () {
          survol = false;
          var porte = VCA.progres < 0.08 && !lecture && surPorte(e.clientX, e.clientY);
          var id = porte ? null : vitrineSous(e.clientX, e.clientY);
          collant.style.cursor = porte || id ? 'pointer' : '';
          montrerBulle(id, e.clientX, e.clientY);
          if (scene3d) scene3d.survoler(id);
        });
      });
    }
    // L'indication « Touche pour ouvrir » disparaît dès que le coffre commence à s'ouvrir
    function majIndication() {
      if (boutonOuvrir) boutonOuvrir.classList.toggle('cache', VCA.progres > 0.035 || !!lecture);
    }
    majIndication();

    // ——— Son : optionnel, coupé par défaut, chargé seulement à la demande ———
    var boutonSon = sec.querySelector('.btn-son'), son = null, sonActif = false, boucleSon = 0, tSon = 0;
    function bouclerSon(maintenant) {
      if (!sonActif) return;
      var dt = tSon ? (maintenant - tSon) / 1000 : 0.016; tSon = maintenant;
      if (VCA.cinemaVisible !== false) son.maj(VCA.progres, dt);
      boucleSon = requestAnimationFrame(bouclerSon);
    }
    if (boutonSon) boutonSon.addEventListener('click', function () {
      if (sonActif) {
        sonActif = false; cancelAnimationFrame(boucleSon); if (son) son.couper();
        boutonSon.setAttribute('aria-pressed', 'false');
        return;
      }
      boutonSon.setAttribute('aria-pressed', 'true');
      (son ? Promise.resolve(son) : import(new URL('son.js', scriptSrc).href).then(function (m) { son = m.creerSon(); return son; }))
        .then(function (s) { sonActif = true; s.activer(); tSon = 0; boucleSon = requestAnimationFrame(bouclerSon); })
        .catch(function () { boutonSon.setAttribute('aria-pressed', 'false'); });
    });

    // Chargement de la scène 3D, après l'affichage du texte
    var lance = false;
    function charger() {
      if (lance || !cinema()) return;
      lance = true;
      var q = new URLSearchParams(location.search);
      import(new URL('scene3d.js', scriptSrc).href).then(function (m) {
        return m.demarrer({ conteneur: sec.querySelector('.cinema-scene'), etat: VCA, qualite: q.get('qualite'), fixe: q.get('fixe') === '1' });
      }).then(function (api) {
        scene3d = api;
        html.classList.add('scene-prete');
      }).catch(function (e) {
        if (window.console) console.warn('Scène 3D indisponible, plan B :', e);
        // Tout en haut de la page, on passe au plan B ; plus bas, on garde l'affiche pour ne pas faire sauter la page.
        if (scrollY < 40) planB();
      });
    }
    if (document.readyState === 'complete') setTimeout(charger, 30);
    else { addEventListener('load', function () { setTimeout(charger, 30); }); setTimeout(charger, 2500); }
  })();
})();
