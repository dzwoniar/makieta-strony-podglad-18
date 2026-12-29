/* KD Nieruchomosci (szablon agent9), main.js
   Zero zaleznosci (bez jQuery). Wszystko opcjonalne: strona dziala bez JS,
   formularz ma natywny fallback HTML5, FAQ to <details>, porownanie pokazuje
   oba scenariusze jeden pod drugim, linia procesu stoi zapalona.
   Formularz, Turnstile, kotwice i okno przy wyjsciu przeniesione 1:1
   z motywow agent7 (carbon-estate 1.4.6) - to sprawdzone na produkcji. */
(function () {
  'use strict';

  var doc = document;
  var ruch = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Uruchom fn, gdy element zbliza sie do ekranu (zapas 800 px). Pomiar ukladu
     sekcji daleko pod zgieciem przy starcie wymuszal przeliczenie calej strony
     w chwili, gdy telefon maluje hero (wzorzec agent7). */
  function kiedyBlisko(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (wpisy) {
      if (!wpisy.some(function (w) { return w.isIntersecting; })) return;
      io.disconnect();
      fn();
    }, { rootMargin: '800px 0px' });
    io.observe(el);
  }

  /* ---------- Menu mobilne ---------- */
  var burger = doc.querySelector('.av-burger');
  var menu = doc.getElementById('av-menu');

  if (burger && menu) {
    var zamknijMenu = function () {
      menu.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
    };
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) zamknijMenu();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) { zamknijMenu(); burger.focus(); }
    });
  }

  /* ---------- Kotwice (#sekcja) a content-visibility ----------
     Sekcje .av-sec maja content-visibility:auto z zastepcza wysokoscia 800 px
     (_STANDARD/12 5.9). Przegladarka liczy cel kotwicy z tych zastepczych
     wysokosci, a w trakcie plynnego przewijania mijane sekcje renderuja sie
     w prawdziwym rozmiarze (portfolio, opinie: duzo wyzsze niz 800 px) - cel
     ucieka w dol i przewijanie konczy sie kilka sekcji za wczesnie (na telefonie
     o kilka ekranow). Dlatego przed skokiem: jeden pelny layout wszystkich sekcji
     (klasa av-cv-off), contain-intrinsic-size:auto zapamietuje prawdziwe
     wysokosci, potem przewijamy i po zatrzymaniu korygujemy, gdyby cos jeszcze
     zmienilo wysokosc (np. widzet doczytany przy zblizeniu). */
  var kotwice = (function () {
    var root = doc.documentElement;

    function cel(hash) {
      if (!hash || hash.length < 2) return null;
      try { return doc.getElementById(decodeURIComponent(hash.slice(1))); } catch (err) { return null; }
    }

    function margines(el) {
      return parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0;
    }

    function odSzczytu(el) {
      return el.getBoundingClientRect().top - margines(el);
    }

    function rozwin() {
      root.classList.add('av-cv-off');
      void root.offsetHeight;          // wymuszony layout z prawdziwymi wysokosciami
    }

    function przewin(el, plynnie) {
      rozwin();
      var koniec = false;
      function popraw() {
        if (koniec) return;
        koniec = true;
        window.removeEventListener('scrollend', popraw);
        if (Math.abs(odSzczytu(el)) > 6) el.scrollIntoView({ block: 'start', behavior: 'instant' });
        // Zapamietana wysokosc (contain-intrinsic-size:auto) zapisuje sie
        // dopiero przy malowaniu klatki, NIE przy wymuszonym layoucie. Zdjecie
        // klasy w tym samym takcie cofaloby sekcje do 800 px (wejscie z adresu
        // /#opinie konczylo 500 px za nisko). Dlatego dwie klatki pozniej
        // i jeszcze jedna kontrola pozycji.
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            root.classList.remove('av-cv-off');
            if (Math.abs(odSzczytu(el)) > 6) el.scrollIntoView({ block: 'start', behavior: 'instant' });
          });
        });
      }
      // Bez behavior: przegladarka bierze scroll-behavior z CSS (plynnie,
      // a przy "ogranicz ruch" od razu).
      el.scrollIntoView(plynnie ? { block: 'start' } : { block: 'start', behavior: 'instant' });
      if (!plynnie || Math.abs(odSzczytu(el)) < 2) { popraw(); return; }
      window.addEventListener('scrollend', popraw);
      window.setTimeout(popraw, 1600);   // Safari < 18 nie zna scrollend
    }

    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href*="#"]');
      if (!a || a.target === '_blank') return;
      if (a.pathname !== window.location.pathname || a.host !== window.location.host) return;
      var el = cel(a.hash);
      if (!el) return;
      e.preventDefault();
      przewin(el, true);
      if (window.location.hash !== a.hash) history.pushState(null, '', a.hash);
      // Fokus na cel (czytniki ekranu, Tab idzie dalej od sekcji), bez drugiego skoku.
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    });

    // Wejscie z linku z #kontakt w adresie: przegladarka skoczyla juz wg
    // zastepczych wysokosci - poprawiamy po zaladowaniu.
    function zAdresu() {
      var el = cel(window.location.hash);
      if (el) przewin(el, false);
    }
    if (doc.readyState === 'complete') zAdresu();
    else window.addEventListener('load', zAdresu);
    window.addEventListener('popstate', zAdresu);

    return { przewin: przewin };
  })();

  /* ---------- dataLayer: klikniecia w CTA ---------- */
  function push(payload) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  }

  doc.addEventListener('click', function (e) {
    var el = e.target.closest('[data-av-cta]');
    if (!el) return;
    push({
      // Klikniecie w telefon dostaje wlasna nazwe: wbudowany trigger GTM na
      // linki tel: bywa wylaczany razem z reszta automatycznych zdarzen.
      event: (el.getAttribute('href') || '').indexOf('tel:') === 0
        ? 'avigon_phone_click' : 'avigon_cta_click',
      cta_id: el.getAttribute('data-av-cta'),
      cta_text: (el.textContent || '').trim().slice(0, 80)
    });
  }, { passive: true });

  /* ---------- Wysokosc nawigacji -> --av-nav-h ----------
     scroll-margin kotwic i przyklejony naglowek FAQ licza od prawdziwej
     wysokosci paska, nie od zgadywanej stalej. */
  (function () {
    var nav = doc.querySelector('.av-nav');
    if (!nav) return;
    function set() { doc.documentElement.style.setProperty('--av-nav-h', nav.offsetHeight + 'px'); }
    set();
    window.addEventListener('resize', set, { passive: true });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(set);
  })();

  /* ---------- Belka z telefonem (telefon) ----------
     Wchodzi za hero, chowa sie przy stopce. Geometria liczona raz (i po
     zmianie rozmiaru), nie w handlerze scrolla - wymuszony reflow (agent7). */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-ctabar]'), function (bar) {
    var hero = doc.getElementById('av-hero');
    var stopka = doc.querySelector('.av-footer');
    var shown = false, heroH = 0, stopkaY = 0, timer = 0;

    function offsetTop(el) { var y = 0; for (var n = el; n; n = n.offsetParent) y += n.offsetTop; return y; }
    function zmierz() {
      heroH = hero ? hero.offsetHeight : 600;
      stopkaY = stopka ? offsetTop(stopka) : Infinity;
    }
    function ustaw(next) {
      window.clearTimeout(timer);
      if (next) {
        bar.hidden = false;
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () { if (shown) bar.classList.add('is-visible'); });
        });
      } else {
        bar.classList.remove('is-visible');
        timer = window.setTimeout(function () { if (!shown) bar.hidden = true; }, 400);
      }
    }
    function toggle() {
      var y = window.scrollY;
      var next = y > heroH * 0.85 && y + window.innerHeight < stopkaY + 40;
      if (next === shown) return;
      shown = next;
      ustaw(next);
    }
    function odswiez() { zmierz(); toggle(); }
    odswiez();
    window.addEventListener('scroll', toggle, { passive: true });
    window.addEventListener('resize', odswiez, { passive: true });
    window.addEventListener('load', odswiez);
  });

  /* ---------- Popup wyjscia ----------
     Wyzwalany, gdy kursor opuszcza okno gora (klasyczny exit intent).
     Swiadomie tylko na desktopie: na mobile nie ma zdarzenia "kursor ucieka",
     a zamiennik oparty na scrollu wyskakuje przypadkiem i psuje wrazenie. */
  var exitRoot = doc.querySelector('[data-av-exit]');
  if (exitRoot && window.matchMedia('(min-width: 1041px)').matches) {
    var exitDialog = exitRoot.querySelector('.av-exit__dialog');

    /* Blokada przewijania tla.

       overflow:hidden na <html> tutaj NIE dziala: motyw ustawia na <body>
       overflow-x:clip (przyciete wstegi portfolio i tasma partnerow), przez co
       body pozostaje wlasnym kontenerem przewijania i strona jedzie dalej pod
       popupem. Zmierzone: html hidden 400 -> 900, html+body hidden 400 -> 900,
       body fixed 0 -> 0. Zostaje wiec position:fixed z zapamietana pozycja,
       zeby po zamknieciu wrocic dokladnie tam, gdzie uzytkownik byl. */
    var exitScrollY = 0;

    var blokujScroll = function () {
      exitScrollY = window.scrollY || doc.documentElement.scrollTop || 0;
      doc.body.style.position = 'fixed';
      doc.body.style.top = (-exitScrollY) + 'px';
      doc.body.style.left = '0';
      doc.body.style.right = '0';
      doc.body.style.width = '100%';
    };

    var odblokujScroll = function () {
      doc.body.style.position = '';
      doc.body.style.top = '';
      doc.body.style.left = '';
      doc.body.style.right = '';
      doc.body.style.width = '';
      window.scrollTo(0, exitScrollY);
    };

    var exitShown = false;
    var lastFocused = null;

    try { exitShown = window.sessionStorage.getItem('av-exit-seen') === '1'; } catch (e) {}

    var focusables = function () {
      return Array.prototype.slice.call(exitDialog.querySelectorAll(
        'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'
      )).filter(function (el) { return el.offsetParent !== null; });
    };

    var closeExit = function () {
      exitRoot.hidden = true;
      exitRoot.classList.remove('is-open');
      odblokujScroll();
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    };

    var openExit = function () {
      if (exitShown) return;
      exitShown = true;
      try { window.sessionStorage.setItem('av-exit-seen', '1'); } catch (e) {}
      lastFocused = doc.activeElement;
      exitRoot.hidden = false;
      // wymuszony reflow, zeby przejscie ruszylo z wartosci poczatkowej
      void exitRoot.offsetWidth;
      exitRoot.classList.add('is-open');
      blokujScroll();
      if (exitDialog) exitDialog.focus();
      push({ event: 'avigon_exit_popup_shown' });
    };

    doc.addEventListener('mouseout', function (e) {
      if (exitShown) return;
      if (e.relatedTarget || e.toElement) return;   // ruch wewnatrz strony
      if (e.clientY > 8) return;                    // ucieczka tylko gora
      openExit();
    });

    exitRoot.querySelectorAll('[data-av-exit-close]').forEach(function (el) {
      el.addEventListener('click', closeExit);
    });

    doc.addEventListener('keydown', function (e) {
      if (exitRoot.hidden) return;
      if (e.key === 'Escape') { closeExit(); return; }
      if (e.key !== 'Tab') return;
      // Pulapka focusu: Tab nie moze wyprowadzic poza otwarty dialog.
      var list = focusables();
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // Po wyslaniu leada popup traci sens.
    doc.addEventListener('av:lead-sent', function () {
      exitShown = true;
      try { window.sessionStorage.setItem('av-exit-seen', '1'); } catch (e) {}
      if (!exitRoot.hidden) closeExit();
    });
  }

  /* ---------- Pokaz w hero (1.2.0, wzor: moodom 1.2.0) ----------
     Zmiana osoby co data-av-pokaz ms (hero.slides_ms, 4000). Slajdy 2..n przychodza
     bez src (hero.php) - adresy podstawiamy 1,2 s po zdarzeniu load, zeby nie
     konkurowaly z LCP. Slajd wchodzi do kolejki dopiero po zaladowaniu pliku.
     Plakietka (imie, rola, licencja) zmienia sie razem ze zdjeciem. Pauza, gdy
     hero jest poza ekranem albo karta ukryta. "Ogranicz ruch" i oszczedzanie
     danych: zostaje pierwsza osoba. */
  (function () {
    var fig = doc.querySelector('[data-av-pokaz]');
    if (!fig || !ruch) return;
    var lacze = navigator.connection;
    if (lacze && (lacze.saveData || /(^|-)2g$/.test(lacze.effectiveType || ''))) return;

    var co = parseInt(fig.getAttribute('data-av-pokaz'), 10) || 4000;
    /* 1.12.3: slajd 1 (zdjecie zespolu) stoi dluzej niz pozostale (hero.slides_first_ms). */
    var pierwszy = parseInt(fig.getAttribute('data-av-pokaz-first'), 10) || co;
    var slajdy = [].slice.call(fig.querySelectorAll('[data-av-slide]'));
    var kto = [].slice.call(fig.querySelectorAll('[data-av-who]'));
    if (slajdy.length < 2) return;
    var gotowe = [true];
    var teraz = 0, widoczny = true;

    function wczytaj(s, i) {
      var img = s.querySelector('img[data-av-src]');
      if (!img) return;
      img.addEventListener('load', function () { gotowe[i] = true; }, { once: true });
      var zestaw = img.getAttribute('data-av-srcset');
      if (zestaw) img.setAttribute('srcset', zestaw);
      img.setAttribute('src', img.getAttribute('data-av-src'));
    }

    function pokaz(n) {
      slajdy[teraz].classList.remove('is-on');
      slajdy[n].classList.add('is-on');
      if (kto[teraz]) { kto[teraz].classList.remove('is-on'); kto[teraz].setAttribute('aria-hidden', 'true'); }
      if (kto[n]) { kto[n].classList.add('is-on'); kto[n].removeAttribute('aria-hidden'); }
      teraz = n;
    }

    function nastepny() {
      if (!widoczny || doc.hidden) return;
      for (var k = 1; k < slajdy.length; k++) {
        var j = (teraz + k) % slajdy.length;
        if (gotowe[j]) { pokaz(j); return; }
      }
    }

    function start() {
      slajdy.forEach(function (s, i) { if (i) wczytaj(s, i); });
      (function krok() {
        window.setTimeout(function () { nastepny(); krok(); }, teraz === 0 ? pierwszy : co);
      })();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (w) { widoczny = w[0].isIntersecting; }).observe(fig);
    }
    if (doc.readyState === 'complete') window.setTimeout(start, 1200);
    else window.addEventListener('load', function () { window.setTimeout(start, 1200); }, { once: true });
  })();

  /* ---------- Porownanie: przelacznik "sam / z KD" ----------
     Wzorzec ARIA tabs: strzalki przelaczaja, Home/End skacza na koniec,
     tylko aktywna zakladka jest w kolejnosci Tab. .is-ready naklada panele
     w jednej komorce siatki (CSS), wiec przelaczenie nie przesuwa strony. */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-vs]'), function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    if (tabs.length < 2) return;

    function wybierz(tab, fokus, animuj) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        panel.classList.toggle('is-active', on);
        // A4 (1.1.0): po przelaczeniu wiersze wchodza kaskada. Klasa zdjeta
        // i dodana po wymuszonym przeliczeniu, zeby animacja ruszyla od nowa
        // przy kazdym kliknieciu. Przy starcie strony - bez animacji.
        panel.classList.remove('is-anim');
        if (on && animuj && ruch) { void panel.offsetWidth; panel.classList.add('is-anim'); }
        // Ukryty panel poza kolejnoscia Tab i czytnikiem, choc dalej zajmuje miejsce.
        if (on) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
        panel.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      box.setAttribute('data-state', tab.classList.contains('av-vs__tab--kd') ? 'kd' : 'alone');
      if (fokus) tab.focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { if (t.getAttribute('aria-selected') !== 'true') wybierz(t, false, true); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault();
        wybierz(tabs[j], true, true);
      });
    });

    var start = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    wybierz(start, false);
    box.classList.add('is-ready');
  });

  /* ---------- Przed / po (1.6.0, z ESTIO 1.1.0) ----------
     Natywny range na calej powierzchni zdjecia przesuwa --ba, a CSS przycina
     "przed" (clip-path) i stawia uchwyt. Mysz, dotyk i strzalki za darmo. */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-ba]'), function (fig) {
    var range = fig.querySelector('.av-ba__range');
    if (!range) return;
    function ustaw() { fig.style.setProperty('--ba', range.value + '%'); }
    range.addEventListener('input', ustaw);
    ustaw();
  });

  /* ---------- VSL (1.12.0, wzorem ESTIO 1.12.0 "Referencje wideo") ----------
     Okladka to zwykly przycisk; plik wideo dostaje src dopiero po kliknieciu,
     wiec do tego czasu strona nie pobiera z niego ani bajtu (PageSpeed).
     Zamkniecie okna zatrzymuje film i zrywa pobieranie (removeAttribute + load). */
  Array.prototype.forEach.call(doc.querySelectorAll('.av-vsl'), function (sek) {
    var dlg = sek.querySelector('.av-vsl__dlg');
    var vid = dlg && dlg.querySelector('.av-vsl__video');
    if (!dlg || !vid) return;
    var zrodlo = null;
    sek.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-av-video]') : null;
      if (!b) return;
      var src = b.getAttribute('data-av-video-src');
      // Przegladarka bez <dialog>: film w nowej karcie zamiast martwego przycisku.
      if (typeof dlg.showModal !== 'function') { window.open(src, '_blank', 'noopener'); return; }
      zrodlo = b;
      vid.poster = b.getAttribute('data-av-video-poster') || '';
      vid.src = src;
      dlg.showModal();
      doc.documentElement.classList.add('av-lb-open');
      var p = vid.play();
      if (p && p.catch) p.catch(function () {}); // autoplay zablokowany: zostaja kontrolki
    });
    dlg.querySelector('.av-lb__close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('av-lb__in')) dlg.close(); });
    dlg.addEventListener('close', function () {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      doc.documentElement.classList.remove('av-lb-open');
      if (zrodlo) zrodlo.focus();
    });
  });

  /* ---------- Linia procesu: przystanki zapalaja sie po kolei ----------
     Jednorazowo, gdy lista wjedzie w ekran. Tylko klasy (opacity, transform
     i kolor w CSS) - nic sprzezonego z przewijaniem (drgalo na iPhonie).
     Lista juz widoczna przy starcie (wejscie z #proces) zostaje zapalona. */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-line]'), function (line) {
    if (!ruch || !('IntersectionObserver' in window)) return;
    var r = line.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    line.classList.add('is-armed');
    var io = new IntersectionObserver(function (wpisy) {
      if (!wpisy.some(function (w) { return w.isIntersecting; })) return;
      io.disconnect();
      line.classList.add('is-on');
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(line);
  });

  /* ---------- Wejscie elementow [data-av-reveal] ----------
     Start, gdy element tylko wjedzie w ekran, koniec po 0,6 s (uwagi
     z przegladow: "konczy sie za pozno i ciezko sie czyta"). Rodzenstwo
     dostaje maly odstep (max 3 x 80 ms). Elementy juz widoczne przy starcie
     zostaja bez animacji. */
  (function () {
    var els = Array.prototype.slice.call(doc.querySelectorAll('[data-av-reveal]'));
    if (!els.length || !ruch || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (wpisy) {
      var i = 0;
      wpisy.forEach(function (w) {
        if (!w.isIntersecting) return;
        io.unobserve(w.target);
        w.target.style.setProperty('--av-d', Math.min(i, 3) * 80 + 'ms');
        w.target.classList.add('is-in');
        i++;
      });
    }, { rootMargin: '0px 0px 40px 0px' });
    var wys = window.innerHeight;
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < wys && r.bottom > 0) return;
      io.observe(el);
    });
  })();

  /* ---------- Karuzela opinii ----------
     Natywne przewijanie z scroll-snap (palec, gladzik, klawiatura); strzalki
     przewijaja o jedna karte. Licznik i stan strzalek z pozycji toru.
     Pomiar dopiero, gdy sekcja jest blisko ekranu (kiedyBlisko), a pod
     content-visibility:auto tor ma zero szerokosci, wiec ResizeObserver
     przelicza po pierwszym prawdziwym ukladzie (_STANDARD/27 6a pkt 17). */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-carousel]'), function (track) {
    var root = track.closest('section') || track.parentNode;
    var prev = root.querySelector('[data-av-prev]');
    var next = root.querySelector('[data-av-next]');
    var pos = root.querySelector('[data-av-pos]');
    var cards = Array.prototype.slice.call(track.children);
    if (!cards.length) return;

    function krok() {
      if (cards.length < 2) return track.clientWidth;
      return cards[1].offsetLeft - cards[0].offsetLeft;
    }
    function sync() {
      var k = krok() || 1;
      var max = track.scrollWidth - track.clientWidth;
      var i = Math.round(track.scrollLeft / k);
      if (pos) pos.textContent = String(Math.min(cards.length, i + 1));
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    }
    function jedz(kierunek) {
      track.scrollBy({ left: kierunek * krok(), behavior: ruch ? 'smooth' : 'auto' });
    }
    if (prev) prev.addEventListener('click', function () { jedz(-1); });
    if (next) next.addEventListener('click', function () { jedz(1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); jedz(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); jedz(-1); }
    });
    var raf = 0;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = window.requestAnimationFrame(function () { raf = 0; sync(); });
    }, { passive: true });
    kiedyBlisko(root, function () {
      sync();
      if ('ResizeObserver' in window) new ResizeObserver(sync).observe(track);
      else window.addEventListener('resize', sync, { passive: true });
    });
  });

  /* "Czytaj calosc" w dlugich opiniach: zdejmuje przyciecie do 7 wierszy. */
  doc.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-av-more]');
    if (!btn) return;
    var karta = btn.closest('.av-quote');
    if (!karta) return;
    var open = karta.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? 'Zwiń' : 'Czytaj całość';
  });

  /* Przycisk "Czytaj calosc" tylko tam, gdzie tekst naprawde jest przyciety
     (szerokosc karty zmienia liczbe wierszy). Sprawdzane przy zblizeniu. */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-more]'), function (btn) {
    var tekst = btn.parentNode.querySelector('[data-av-clamp]');
    if (!tekst) return;
    kiedyBlisko(btn.parentNode, function () {
      if (tekst.scrollHeight <= tekst.clientHeight + 2) btn.hidden = true;
    });
  });

  /* ---------- Formularz leadowy ---------- */
  /* Formularz w WLASNEJ funkcji (wzorzec 1.1.0). Do tej wersji warunek ponizej
     stal na poziomie calego pliku i przy braku window.AV (dane z
     wp_localize_script) konczyl CALY main.js - razem z mini-sliderem,
     lightboxem, filmami i nagraniem w sekcji Zespol, ktore AV nie potrzebuja.
     Zmierzone: na stronie bez AV te moduly po cichu sie nie uruchamialy. */
  (function () {
  if (typeof window.AV === 'undefined') return;

  /* Walidacja numeru po stronie przegladarki, lustro reguly z inc/forms.php.
     Bez niej blad w numerze wychodzil dopiero na serwerze, a tam stoi ZA bramka
     antyspamowa: uzytkownik z literowka w numerze dostawal komunikat o bocie
     zamiast informacji, co poprawic. To jest wylacznie szybki feedback, serwer
     i tak sprawdza wszystko jeszcze raz. */
  function normalizujTelefon(raw) {
    var n = String(raw || '').trim().replace(/[\s\-().]/g, '');
    if (n.indexOf('00') === 0) n = '+' + n.slice(2);
    if (n.charAt(0) === '+') return /^\+\d{8,15}$/.test(n) ? n : '';
    if (!/^\d+$/.test(n)) return '';
    if (n.length === 9) return n;
    if (n.length === 10 && n.charAt(0) === '0') return n;
    if (n.length === 11 && n.indexOf('48') === 0) return '+' + n;
    return '';
  }

  /* Token Turnstile jest JEDNORAZOWY. Po kazdej probie wysylki trzeba wygenerowac
     nowy, inaczej powtorka konczy sie odpowiedzia timeout-or-duplicate, czyli
     "juz zuzyty", i uzytkownik dostaje komunikat o bocie.

     Scenariusz z produkcji: pierwsza wysylka zuzywa token i odpada na walidacji
     numeru, uzytkownik poprawia numer, wysyla ponownie TYM SAMYM tokenem i od tej
     chwili nie jest w stanie wyslac formularza wcale. */
  function odswiezTurnstile(form) {
    if (!window.turnstile) return;
    var widget = form.querySelector('.cf-turnstile');
    if (!widget || !widget.hasAttribute('data-av-ts')) return;
    try { window.turnstile.reset(widget.getAttribute('data-av-ts')); } catch (e) {}
  }

  /* Turnstile na interakcje (inc/integrations.php, wzorzec kwadrat-warszawski
     1.17.2). Skrypt Cloudflare nie startuje przy wejsciu na strone, tylko przy
     pierwszym dotknieciu formularza, i renderuje widget TYLKO tego formularza.
     Wysylka bez tokenu czeka na niego (czekajNaToken), wiec szybki klik
     "Wyslij" nie konczy sie odrzuceniem. */
  var tsSkrypt = null;
  function ladujTurnstile() {
    if (tsSkrypt) return tsSkrypt;
    tsSkrypt = new Promise(function (ok, blad) {
      if (window.turnstile) { ok(); return; }
      var s = doc.createElement('script');
      s.src = window.AV.turnstile;
      s.async = true;
      s.onload = function () { ok(); };
      s.onerror = function () { tsSkrypt = null; blad(); }; // kolejna proba przy nastepnej interakcji
      doc.head.appendChild(s);
    });
    return tsSkrypt;
  }

  function renderujTurnstile(form) {
    var w = form.querySelector('.cf-turnstile');
    if (!w || !window.AV || !window.AV.turnstile) return Promise.resolve(null);
    if (w.hasAttribute('data-av-ts')) return Promise.resolve(w);
    return ladujTurnstile().then(function () {
      if (!w.hasAttribute('data-av-ts')) {
        // Parametry z atrybutow data-* (_lead-form.php), podane jawnie.
        // is-ready rozwija pole widgetu z zerowej wysokosci (main.css):
        // formularz nie trzyma pod niego rezerwy, wiec miejsce robi sie tutaj.
        w.classList.add('is-ready');
        var id = window.turnstile.render(w, {
          sitekey: w.getAttribute('data-sitekey'),
          appearance: w.getAttribute('data-appearance') || 'always',
          language: w.getAttribute('data-language') || 'pl',
          action: w.getAttribute('data-action') || undefined,
          'refresh-expired': 'auto',
          'response-field-name': 'cf-turnstile-response'
        });
        w.setAttribute('data-av-ts', id);
      }
      return w;
    });
  }

  function czekajNaToken(form) {
    return renderujTurnstile(form).then(function (w) {
      if (!w) return;
      return new Promise(function (ok) {
        var start = Date.now();
        (function sprawdz() {
          var t = '';
          try { t = window.turnstile.getResponse(w.getAttribute('data-av-ts')) || ''; } catch (e) {}
          // Po 20 s wysylamy mimo braku tokenu: serwer odrzuci z komunikatem,
          // zamiast zostawic uzytkownika z wiecznie krecacym sie przyciskiem.
          if (t || Date.now() - start > 20000) ok(); else window.setTimeout(sprawdz, 150);
        })();
      });
    }, function () { /* skrypt sie nie wczytal: wysylka pojdzie, serwer zdecyduje */ });
  }

  function setFieldError(form, name, message) {
    var span = form.querySelector('[data-err="' + name + '"]');
    if (!span) return;
    span.textContent = message || '';

    var field = span.closest('.av-field, .av-consent');
    if (field) field.classList.toggle('av-field--invalid', !!message);

    // aria-invalid mowi czytnikowi ekranu, ze TO pole jest bledne;
    // sam czerwony obramowanie jest dla niego niewidoczne.
    var input = form.querySelector('[name="' + name + '"]');
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  }

  function clearErrors(form) {
    form.querySelectorAll('[data-err]').forEach(function (span) {
      span.textContent = '';
      var field = span.closest('.av-field, .av-consent');
      if (field) field.classList.remove('av-field--invalid');
    });
    form.querySelectorAll('[aria-invalid]').forEach(function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  doc.querySelectorAll('[data-av-form]').forEach(function (form) {
    var status = form.querySelector('.av-form__status');
    var submit = form.querySelector('button[type="submit"]');
    var label = submit ? submit.textContent : '';
    var busy = false;

    // Pierwsze dotkniecie formularza startuje Turnstile, zanim ktos skonczy pisac.
    ['focusin', 'pointerdown', 'touchstart'].forEach(function (ev) {
      form.addEventListener(ev, function () { renderujTurnstile(form).catch(function () {}); },
        { once: true, passive: true });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;

      clearErrors(form);

      // Walidacja po stronie klienta tylko dla szybkiego feedbacku -
      // serwer i tak waliduje wszystko jeszcze raz.
      if (!form.checkValidity()) {
        var invalid = form.querySelector(':invalid');
        if (invalid) {
          var n = invalid.getAttribute('name');
          setFieldError(form, n, invalid.validationMessage);
          invalid.focus();
        }
        return;
      }

      // Numer sprawdzamy osobno: type="tel" nie waliduje formatu, wiec bez tego
      // blad wychodzilby dopiero na serwerze, za bramka antyspamowa.
      var polePhone = form.querySelector('[name="av_phone"]');
      if (polePhone && normalizujTelefon(polePhone.value) === '') {
        setFieldError(form, 'av_phone', window.AV.i18n.phone);
        polePhone.focus();
        return;
      }

      busy = true;
      // Kopiujemy wartosci przed wysylka: po sukcesie wolamy form.reset(),
      // wiec odczyt z pol dalby puste stringi w zdarzeniu konwersji.
      var czytaj = function (n) {
        var el = form.querySelector('[name="' + n + '"]');
        return el ? String(el.value || '').trim() : '';
      };
      var wyslane = { name: czytaj('av_name'), phone: czytaj('av_phone'), email: czytaj('av_email') };
      var zTurnstile = !!(window.AV && window.AV.turnstile);
      if (submit) {
        submit.disabled = true;
        submit.textContent = (zTurnstile && window.AV.i18n.verifying) || window.AV.i18n.sending;
      }
      if (status) { status.textContent = ''; status.removeAttribute('data-state'); }

      // FormData budujemy DOPIERO gdy jest token: widget Turnstile wstawia pole
      // cf-turnstile-response do formularza, a przy renderze na interakcje moze
      // go jeszcze nie byc w chwili klikniecia "Wyslij".
      var budujDane = function () {
        var data = new FormData(form);
        data.append('action', 'av_lead');
        data.append('av_source', form.getAttribute('data-source') || '');
        data.append('av_page', window.location.href);
        return data;
      };

      // Nonce nie siedzi w HTML (ten lezy w cache i token by w nim wygasl).
      // Przy wylaczonym Turnstile pobieramy swiezy tuz przed wysylka; przy
      // wlaczonym serwer go nie sprawdza, a czekamy na token widgetu.
      var przedWysylka = zTurnstile
        ? czekajNaToken(form).then(budujDane)
        : fetch(window.AV.ajax, {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            body: new URLSearchParams({ action: 'av_lead_nonce' })
          })
            .then(function (r) { return r.json(); })
            .then(function (res) {
              var data = budujDane();
              if (res && res.success) data.append('nonce', res.data.nonce);
              return data;
            })
            .catch(function () { return budujDane(); });

      przedWysylka
        .then(function (data) {
          if (submit) submit.textContent = window.AV.i18n.sending;
          return fetch(window.AV.ajax, { method: 'POST', body: data, credentials: 'same-origin' });
        })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (res) {
          if (res && res.success) {
            form.reset();
            if (status) {
              status.textContent = res.data.message;
              status.setAttribute('data-state', 'ok');
            }
            // Kontener startuje z opoznieniem, wiec przed pchnieciem konwersji
            // budzimy go recznie. Kolejka dataLayer i tak by go odtworzyla, ale
            // przy konwersji nie ma powodu czekac na bezczynnosc przegladarki.
            window.dispatchEvent(new Event('pointerdown'));

            // Wartosci czytamy z TEGO formularza, nie przez document.querySelector:
            // na stronie sa trzy formularze i selektor zlapalby pierwszy z brzegu.
            var pole = function (n) {
              var el = form.querySelector('[name="' + n + '"]');
              return el ? String(el.value || '').trim() : '';
            };
            push({
              event: res.data.event || 'avigon_form_success',
              form_id: form.getAttribute('id') || '',
              form_source: form.getAttribute('data-source') || '',
              site: (window.AV && window.AV.site) || location.hostname,
              email: wyslane.email,
              phone: wyslane.phone,
              name: wyslane.name
            });
            doc.dispatchEvent(new CustomEvent('av:lead-sent'));
            if (res.data.redirect) {
              window.setTimeout(function () { window.location.href = res.data.redirect; }, 800);
            }
            return;
          }

          var d = (res && res.data) || {};
          if (d.fields) {
            var names = Object.keys(d.fields);
            names.forEach(function (name) { setFieldError(form, name, d.fields[name]); });
            var first = names.length && form.querySelector('[name="' + names[0] + '"]');
            if (first) first.focus();
          }
          if (status) {
            status.textContent = d.message || window.AV.i18n.error;
            status.setAttribute('data-state', 'err');
          }
        })
        .catch(function () {
          if (status) {
            status.textContent = window.AV.i18n.error;
            status.setAttribute('data-state', 'err');
          }
        })
        .finally(function () {
          odswiezTurnstile(form);
          busy = false;
          if (submit) { submit.disabled = false; submit.textContent = label; }
        });
    });
  });
  })();
})();
