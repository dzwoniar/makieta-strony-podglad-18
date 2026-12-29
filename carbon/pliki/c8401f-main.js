/* Avigon Base, main.js
   Zero zaleznosci (bez jQuery). Wszystko opcjonalne: strona dziala bez JS,
   formularz ma natywny fallback HTML5, FAQ to <details>, menu jest widoczne na desktopie. */
(function () {
  'use strict';

  var doc = document;

  /* Uruchom fn, gdy element zbliza sie do ekranu (zapas 800 px). Dla kodu,
     ktory mierzy uklad sekcji daleko pod zgieciem (slider, karuzela opinii):
     pomiar przy starcie wymuszal przeliczenie ukladu calej strony w chwili,
     gdy telefon maluje hero (PSI mobile: wymuszone przeformatowanie 134 ms,
     1.6.11). Bez IntersectionObserver - od razu, jak dotad. */
  function kiedyBlisko(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (wpisy) {
      if (!wpisy.some(function (w) { return w.isIntersecting; })) return;
      io.disconnect();
      fn();
    }, { rootMargin: '800px 0px' });
    io.observe(el);
  }

  /* ---------- Zaslona startowa ----------
     CSS sam zamyka ja w 3.00 s, wiec ten kod tylko przyspiesza. Po starcie
     animacji zamykajacej (2.55 s) nie wtracamy sie: zdjecie klasy cofneloby
     opacity do 1 i dalo mrugniecie tuz przed koncem. */
  var preloader = doc.querySelector('[data-av-preloader]');
  if (preloader) {
    var PRE_MIN = 1000;   // minimum na ekranie, zeby nie mrugnela i zniknela
    var PRE_CAP = 2400;   // po tym progu animacja CSS juz zamyka, nie wchodzimy

    var closePreloader = function () {
      var now = (window.performance && window.performance.now) ? window.performance.now() : PRE_MIN;
      if (now > PRE_CAP) return;
      // performance.now() liczy od startu nawigacji, wiec to jest reszta do minimum.
      window.setTimeout(function () {
        preloader.classList.add('is-done');
      }, Math.max(0, PRE_MIN - now));
    };

    if (doc.readyState === 'complete') closePreloader();
    else window.addEventListener('load', closePreloader);
  }

  /* ---------- Menu mobilne ---------- */
  var burger = doc.querySelector('.av-burger');
  var menu = doc.getElementById('av-menu');

  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        menu.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
      }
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

  /* ---------- Wysokosc naglowka -> --av-head-h ----------
     Hero ma miescic sie w jednym ekranie, wiec potrzebuje dokladnej wysokosci
     paska i nawigacji. Zgadywanie stalej wartosci rozjezdza sie przy kazdej
     zmianie logo, czcionki albo breakpointu. */
  var head = (function () {
    var tb = doc.querySelector('.av-topbar');
    var nav = doc.querySelector('.av-nav');
    function set() {
      var navH = nav ? nav.offsetHeight : 0;
      var h = (tb ? tb.offsetHeight : 0) + navH;
      doc.documentElement.style.setProperty('--av-head-h', h + 'px');
      // Sama nawigacja jest sticky (topbar odjezdza), wiec elementy przyklejone
      // w tresci musza omijac tylko ja.
      doc.documentElement.style.setProperty('--av-nav-h', navH + 'px');
    }
    set();
    window.addEventListener('resize', set, { passive: true });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(set);
    return set;
  })();

  /* ---------- Plywajaca belka CTA ----------
     Pokazuje sie za hero, znika przy sekcji kontaktowej. Bez tego drugiego
     warunku belka zaslanialaby formularz, do ktorego sama kieruje. */
  // Obie belki (desktopowa i telefoniczna na mobile) chodza po tej samej
  // regule: pokaz za hero, schowaj przy formularzu albo stopce.
  Array.prototype.forEach.call(doc.querySelectorAll('[data-av-ctabar]'), function (ctabar) {
    var heroEl = doc.getElementById('av-hero');
    // Od 1.7.0 formularzy jest dwa: drugi w kolejnosci sekcji i w stopce
    // strony. Belka chowa sie przy KAZDYM z nich, a nie "od pierwszego w dol":
    // przy formularzu tuz pod hero stary warunek (scroll < pozycja formularza)
    // byl falszywy przez cala reszte strony i belka nie pokazywala sie nigdy.
    var formy = Array.prototype.slice.call(doc.querySelectorAll('[data-av-contact]'));
    // Belka telefoniczna na mobile ma data-av-ctabar="footer": nie zaslania
    // nic istotnego, wiec zostaje na ekranie do samej stopki. Podstrony
    // (polityka prywatnosci) nie maja formularza i tez lapia sie na stopke.
    var footerEl = doc.querySelector('.av-footer');
    var doStopki = ctabar.getAttribute('data-av-ctabar') === 'footer' || !formy.length;
    var shown = false;
    // Zamkniecie dziala do konca odwiedzin tej strony, ale NIE przezywa
    // odswiezenia: po przeladowaniu belka ma pojawic sie znowu.
    var closed = false;

    var offsetTop = function (el) {
      var y = 0;
      for (var n = el; n; n = n.offsetParent) y += n.offsetTop;
      return y;
    };

    // Geometria liczona raz, a nie przy kazdym scrollu: odczyt offsetHeight
    // w handlerze scrolla to wymuszony reflow (PSI "Unikaj wymuszonego
    // przepływu", 1.6.11).
    var obszary = [];
    var heroH = 0;
    var zmierz = function () {
      obszary = [];
      var cele = doStopki ? (footerEl ? [footerEl] : []) : formy;
      for (var i = 0; i < cele.length; i++) {
        var gora = offsetTop(cele[i]);
        obszary.push([gora, gora + cele[i].offsetHeight]);
      }
      heroH = heroEl ? heroEl.offsetHeight : 0;
    };

    var zaslania = function () {
      var gora = window.scrollY;
      var dol = gora + window.innerHeight;
      var ostatniDol = 0;
      for (var i = 0; i < obszary.length; i++) {
        // Stopka: chowamy od jej gornej krawedzi w dol i juz nie wracamy.
        if (doStopki) { if (dol > obszary[i][0]) return true; }
        // Formularz: chowamy tylko dopoki jest na ekranie (z zapasem 120 px).
        else if (dol > obszary[i][0] - 120 && gora < obszary[i][1] + 120) return true;
        if (obszary[i][1] > ostatniDol) ostatniDol = obszary[i][1];
      }
      // Ponizej OSTATNIEGO formularza belka nie ma juz do czego zachecac:
      // czytelnik wlasnie go minal, a dalej jest tylko tekst i stopka.
      return !doStopki && ostatniDol > 0 && gora > ostatniDol;
    };

    // Plynne wejscie i wyjscie (1.2.1). Do 1.2.0 hidden i is-visible zmienialy
    // sie w tej samej chwili: z display:none przejscie nie mialo stanu
    // poczatkowego, a przy chowaniu belka znikala, zanim zdazyla zjechac.
    // Teraz: pokaz = zdejmij hidden, klase dodaj klatke pozniej (podwojny rAF,
    // bez wymuszonego przeliczenia ukladu w handlerze scrolla); schowaj = zdejmij
    // klase, hidden (poza kolejnoscia Tab i czytnikiem) dopiero po wyjezdzie.
    var hideTimer = 0;
    var ustawBelke = function (next) {
      window.clearTimeout(hideTimer);
      if (next) {
        ctabar.hidden = false;
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () {
            if (shown) ctabar.classList.add('is-visible');
          });
        });
      } else {
        ctabar.classList.remove('is-visible');
        hideTimer = window.setTimeout(function () { if (!shown) ctabar.hidden = true; }, 600);
      }
    };

    var toggleBar = function () {
      var pastHero = heroH ? window.scrollY > heroH * 0.9 : window.scrollY > 600;
      var next = !closed && pastHero && !zaslania();
      if (next === shown) return;
      shown = next;
      ustawBelke(next);
    };

    var closeBtn = ctabar.querySelector('[data-av-ctabar-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        closed = true;
        shown = false;
        ustawBelke(false);
      });
    }

    var odswiez = function () { zmierz(); toggleBar(); };
    odswiez();
    window.addEventListener('scroll', toggleBar, { passive: true });
    window.addEventListener('resize', odswiez, { passive: true });
    // Obrazy dociagane leniwie zmieniaja wysokosc strony juz po DOMContentLoaded.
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

  /* ---------- FAQ: plynne rozwijanie ----------
     <details> nie animuje sie natywnie, wiec animujemy wysokosc wewnetrznego
     panelu. Trzy rzeczy, ktore w naiwnej wersji powoduja szarpanie:
       1. brak wymuszonego reflow miedzy ustawieniem stanu poczatkowego
          i docelowego, przez co przegladarka scala je w jeden skok,
       2. czekanie na transitionend zanim zamkniemy <details> - szybkie
          klikniecie trafia w trwajaca animacje i wyglada jak zawieszenie,
       3. pozostawienie sztywnej wysokosci po otwarciu, przez co pozniejszy
          reflow tresci nic nie zmienia.
     Kazdy panel trzyma wlasny uchwyt animacji i potrafi ja przerwac. */
  var faqList = doc.querySelector('.av-faq__list');
  if (faqList) {
    var reduceFaq = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    faqList.classList.add('av-faq--js');

    var items = Array.prototype.slice.call(faqList.querySelectorAll('.av-faq__item'));

    items.forEach(function (item) {
      var panel = item.querySelector('.av-faq__panel');
      var summary = item.querySelector('summary');
      if (!panel || !summary) return;

      item._avAnim = null;

      var stop = function () {
        if (item._avAnim) { item._avAnim.cancel(); item._avAnim = null; }
      };

      var open = function () {
        stop();
        item.open = true;
        if (reduceFaq) { panel.style.height = 'auto'; return; }
        var target = panel.scrollHeight;
        item._avAnim = panel.animate(
          [{ height: '0px' }, { height: target + 'px' }],
          { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' }
        );
        // height:auto po animacji, zeby pozniejszy reflow tresci dzialal
        item._avAnim.onfinish = function () { panel.style.height = 'auto'; item._avAnim = null; };
      };

      var close = function () {
        stop();
        if (reduceFaq) { panel.style.height = '0px'; item.open = false; return; }
        var from = panel.scrollHeight;
        panel.style.height = from + 'px';
        item._avAnim = panel.animate(
          [{ height: from + 'px' }, { height: '0px' }],
          { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }
        );
        item._avAnim.onfinish = function () {
          panel.style.height = '0px';
          item.open = false;          // dopiero teraz, zeby tresc nie znikla w trakcie
          item._avAnim = null;
        };
      };

      if (item.open) panel.style.height = 'auto';

      summary.addEventListener('click', function (e) {
        e.preventDefault();
        if (item.open) { close(); return; }
        // Jedna odpowiedz naraz: dluga lista otwartych pozycji gubi sens FAQ.
        items.forEach(function (other) {
          if (other !== item && other.open) {
            var op = other.querySelector('.av-faq__panel');
            if (!op) return;
            if (other._avAnim) { other._avAnim.cancel(); other._avAnim = null; }
            if (reduceFaq) { op.style.height = '0px'; other.open = false; return; }
            var h = op.scrollHeight;
            op.style.height = h + 'px';
            other._avAnim = op.animate(
              [{ height: h + 'px' }, { height: '0px' }],
              { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }
            );
            other._avAnim.onfinish = function () {
              op.style.height = '0px'; other.open = false; other._avAnim = null;
            };
          }
        });
        open();
      });
    });
  }

  /* ---------- Suwak przed/po ----------
     Zrodlem prawdy jest <input type=range>: dziala z klawiatury i czytnika
     ekranu za darmo, a mysz i dotyk obsluguje przegladarka. JS tylko przepisuje
     jego wartosc na szerokosc przycietej warstwy. */
  doc.querySelectorAll('[data-av-ba]').forEach(function (root) {
    var clip = root.querySelector('[data-av-ba-clip]');
    var handle = root.querySelector('[data-av-ba-handle]');
    var input = root.querySelector('[data-av-ba-input]');
    if (!clip || !input) return;

    var apply = function () {
      var v = Math.min(100, Math.max(0, parseFloat(input.value) || 0));
      clip.style.width = v + '%';
      if (handle) handle.style.left = v + '%';
    };

    input.addEventListener('input', apply);
    root.classList.add('is-live');
    apply();
  });

  /* ---------- Slider (portfolio, partnerzy) ----------
     Baza to scroll-snap w CSS, bez JS slider dziala jak przewijalna lista.
     JS dokłada strzalki, kropki i klawiature. Nic tu nie jest wymagane do czytania tresci. */
  doc.querySelectorAll('[data-av-slider]').forEach(function (root) {
    var track = root.querySelector('[data-av-track]');
    if (!track) return;

    var slides = Array.prototype.slice.call(track.children);
    var prev = root.querySelector('[data-av-slide="prev"]');
    var next = root.querySelector('[data-av-slide="next"]');
    var dotsBox = root.querySelector('[data-av-dots]');
    var dots = [];

    if (slides.length < 2) {
      root.classList.add('is-static');
      return;
    }

    /* Ile slajdow miesci sie naraz, potrzebne, zeby ostatnia "strona"
       nie byla pusta i zeby kropek bylo tyle, ile realnych pozycji. */
    /* Karty moga miec rozne szerokosci (portfolio), wiec pozycji nie da sie
       policzyc z jednej stalej. Liczymy ja z realnych offsetow slajdow. */
    function offsets() {
      return slides.map(function (s) { return s.offsetLeft - track.offsetLeft; });
    }

    /* Rozstaw kart (szerokosc + odstep) i ile ich wchodzi w kadr.
       Liczone z realnych offsetow, bo karty moga miec rozne szerokosci. */
    function rozstaw() {
      var o = offsets();
      if (o.length > 1 && o[1] > o[0]) return o[1] - o[0];
      return slides[0] ? slides[0].offsetWidth : 1;
    }

    /* Tryb STRON (data-av-strony): jedno klikniecie przesuwa o caly kadr,
       nie o jedna karte. Portfolio pokazuje dwa duze zdjecia naraz i klikniecie
       ma dawac kolejne dwa - prosba klienta 23.09.2026. Bez atrybutu slider
       chodzi po jednej karcie, jak dotad. */
    var poStronach = root.hasAttribute('data-av-strony');

    function naWidok() {
      if (!poStronach) return 1;
      var r = rozstaw();
      return r > 0 ? Math.max(1, Math.round(track.clientWidth / r)) : 1;
    }

    function pages() {
      if (poStronach) return Math.max(1, Math.ceil(slides.length / naWidok()));
      var max = track.scrollWidth - track.clientWidth;
      var o = offsets();
      var n = o.filter(function (x) { return x <= max + 1; }).length;
      return Math.max(1, n);
    }

    function current() {
      // Dojechany koniec toru to zawsze ostatnia strona. Bez tego karta ostatniej
      // strony moze byc blizej innej pozycji i strzalka "dalej" nigdy by sie nie
      // wylaczyla. (Poprawka przeniesiona z freedom-anna-soszynska 1.4.0.)
      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 2) return pages() - 1;
      var o = offsets(), x = track.scrollLeft, best = 0, dist = Infinity;
      for (var i = 0; i < o.length; i++) {
        var d = Math.abs(o[i] - x);
        if (d < dist) { dist = d; best = i; }
      }
      if (poStronach) return Math.min(Math.floor(best / naWidok()), pages() - 1);
      return Math.min(best, pages() - 1);
    }

    /* Doladowanie z wyprzedzeniem.

       Slajdy poza kadrem leza w viewporcie pionowo, ale nie poziomo, wiec
       observer lazyloadu ich nie widzi i zdjecie wchodzi dopiero PO przesunieciu.
       Stad bialy blysk przy kazdym kliknieciu strzalki.

       LiteSpeed Cache podmienia src na placeholder SVG i chowa prawdziwy adres
       w data-src (a dla <source> w data-srcset), wiec obslugujemy oba warianty:
       jego i natywny loading="lazy". */
    function unlazy(img) {
        if (!img || img.getAttribute('data-av-eager')) return;

        /* Ujecia mini-slidera poza aktywnym maja zostac nietkniete: ich adres
           celowo nie siedzi w src (patrz template-parts/_mini-slider.php).
           Wyprzedzajace doladowanie wstegi sprzedanych nie ma tu nic do roboty
           - o pobranie kolejnego ujecia dba sam mini-slider, gdy przychodzi
           jego kolej. Aktywne ujecie przepuszczamy normalnie. */
        var mini = img.closest ? img.closest('.av-mini__slide') : null;
        if (mini && !mini.classList.contains('is-active')) return;

        img.setAttribute('data-av-eager', '1');

        var pic = img.parentNode;
        if (pic && pic.tagName === 'PICTURE') {
            var src = pic.querySelectorAll('source[data-srcset]');
            for (var k = 0; k < src.length; k++) {
                src[k].srcset = src[k].getAttribute('data-srcset');
                src[k].removeAttribute('data-srcset');
            }
        }
        // srcset przed src: inaczej przegladarka zdazy pobrac zly kandydat.
        var ss = img.getAttribute('data-srcset');
        if (ss) { img.srcset = ss; img.removeAttribute('data-srcset'); }
        var sr = img.getAttribute('data-src');
        if (sr) { img.src = sr; img.removeAttribute('data-src'); }
        img.removeAttribute('data-lazyloaded');
        img.loading = 'eager';
    }

    // Doladowanie z wyprzedzeniem dopiero, gdy slider jest blisko ekranu
    // (_STANDARD/27 par. 6a pkt 22, kod z polnoc-konrad-budzyk 1.15.3). Bez tego
    // sync() przy starcie zdejmowal lazyload z czterech pierwszych kart kazdego
    // slidera i zdjecia szly w pierwszej sekundzie razem z hero. Obserwujemy
    // sekcje, nie slider: wnetrze sekcji z content-visibility:auto nie ma
    // ukladu, dopoki sekcja nie wjedzie na ekran.
    var blisko = !('IntersectionObserver' in window);
    if (!blisko) {
      var sekcja = root.closest('section') || root;
      var ioBlisko = new IntersectionObserver(function (wpisy) {
        if (!wpisy[0].isIntersecting) return;
        ioBlisko.disconnect();
        blisko = true;
        preload(poStronach ? current() * naWidok() : current(), 4);
      }, { rootMargin: '600px 0px' });
      ioBlisko.observe(sekcja);
    }

    function preload(from, count) {
        if (!blisko) return;
        for (var i = Math.max(0, from); i < Math.min(slides.length, from + count); i++) {
            var imgs = slides[i].getElementsByTagName('img');
            for (var j = 0; j < imgs.length; j++) unlazy(imgs[j]);
        }
    }

    function goTo(i) {
      var max = pages() - 1;
      var strona = Math.min(Math.max(i, 0), max);
      // W trybie stron indeks strony trzeba przelozyc na indeks karty.
      var target = poStronach ? Math.min(strona * naWidok(), slides.length - 1) : strona;
      var slide = slides[target];
      if (!slide) return;
      // Zapas 5 kart: klikniecie moze wyprzedzic plynne przewijanie, wiec
      // liczymy od celu, a nie od aktualnej pozycji.
      preload(target, 5);
      // Ostatnia strona jedzie do KONCA toru, nie do poczatku swojej karty.
      // Poczatek ostatniej mieszczacej sie karty lezy przed koncem, wiec
      // przewijanie do niego zostawialo ostatnie sprzedane uciete za krawedzia.
      var left = strona === max ? track.scrollWidth - track.clientWidth
                                : slide.offsetLeft - track.offsetLeft;
      track.scrollTo({ left: left, behavior: 'smooth' });
      // Przegladarki bez 'scrollend' (Safari < 18): stan po dojechaniu.
      window.setTimeout(sync, 600);
    }

    function buildDots() {
      if (!dotsBox) return;
      var n = pages();
      if (dots.length === n) return;
      dotsBox.textContent = '';
      dots = [];
      for (var i = 0; i < n; i++) {
        var li = doc.createElement('li');
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'av-slider__dot';
        // Pojemnik kropek ma aria-hidden="true", a element, ktory lapie fokus
        // wewnatrz aria-hidden, to bledny stan: czytnik ekranu nie ma czego
        // przeczytac, gdy tabulator sie tu zatrzyma. Kropki sa dodatkiem do
        // strzalek, ktore niosa pelne etykiety, wiec zostaja poza kolejnoscia
        // czytania i poza tabulatorem.
        b.tabIndex = -1;
        b.setAttribute('aria-label', 'Pozycja ' + (i + 1) + ' z ' + n);
        (function (idx) {
          b.addEventListener('click', function () { goTo(idx); });
        })(i);
        li.appendChild(b);
        dotsBox.appendChild(li);
        dots.push(b);
      }
    }

    function sync() {
      var i = current();
      var max = pages() - 1;
      preload(i, 4);
      if (prev) prev.disabled = i <= 0;
      if (next) next.disabled = i >= max;
      dots.forEach(function (d, idx) {
        var on = idx === i;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-current', on ? 'true' : 'false');
      });
    }

    if (prev) prev.addEventListener('click', function () { goTo(current() - 1); });
    if (next) next.addEventListener('click', function () { goTo(current() + 1); });

    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current() + 1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(current() - 1); }
    });

    var raf = 0;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = window.requestAnimationFrame(function () { raf = 0; sync(); });
    }, { passive: true });
    // Drugi zaplon po zatrzymaniu przewijania: gdy ostatnia klatka nie dostanie
    // rAF, strzalki zostalyby w stanie sprzed konca toru.
    track.addEventListener('scrollend', sync, { passive: true });

    var gotowy = false;   // do pierwszego zblizenia sekcji nic nie mierzymy
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      if (!gotowy) return;   // emulacja telefonu (tez w PSI) odpala resize przy starcie
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { buildDots(); sync(); }, 150);
    }, { passive: true });

    root.classList.add('is-live');
    // Kropki i strzalki licza pozycje slajdow (uklad) - dopiero przy zblizeniu.
    kiedyBlisko(root, function () { gotowy = true; buildDots(); sync(); });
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
  /* -------------------------------------------------------------------------
   * Wyceniarka: pola o nieruchomosci -> opis w ukrytym polu av_message.
   *
   * Serwer nie zna nazw "wyc_*" i nie ma ich znac. Handler leada ma jeden
   * komplet pol, ktory sanityzuje i limituje; nowa sekcja nie moze go
   * rozszerzac, bo kazde nowe pole to nowa rzecz do walidacji. Sklejamy
   * wiec opis po stronie przegladarki i wkladamy go tam, gdzie handler
   * i tak zaglada.
   *
   * Przeliczamy przy kazdej zmianie, a nie przy wysylce: listener submitu
   * formularza jest juz zarejestrowany wyzej, wiec nasz odpalilby sie po nim
   * i FormData wyszlaby ze starym opisem.
   * ---------------------------------------------------------------------- */
  doc.querySelectorAll('[data-av-wyc-out]').forEach(function (out) {
    var form = out.closest('form');
    if (!form) return;

    function zbierz() {
      var czesci = [];
      form.querySelectorAll('[data-av-wyc]').forEach(function (el) {
        if ((el.type === 'radio' || el.type === 'checkbox') && !el.checked) return;
        var v = String(el.value || '').trim();
        if (v === '') return;
        czesci.push(el.getAttribute('data-av-wyc') + ': ' + v + (el.getAttribute('data-av-wyc-suffix') || ''));
      });
      out.value = czesci.join(', ').slice(0, 2000);
    }

    form.addEventListener('change', zbierz);
    form.addEventListener('input', zbierz);
    // form.reset() po udanej wysylce przywraca wartosci domyslne, wiec opis
    // trzeba zlozyc od nowa, inaczej kolejne zgloszenie poszloby ze starym.
    doc.addEventListener('av:lead-sent', function () { window.setTimeout(zbierz, 0); });
    zbierz();
  });
  /* -------------------------------------------------------------------------
   * Rolka wideo w ramce telefonu (template-parts/reel.php).
   *
   * _STANDARD/22-VIDEO-VSL.md: w HTML-u jest tylko plakat. <video> albo
   * <iframe> wstrzykujemy po window.load ALBO przy zblizeniu sekcji do ekranu,
   * co nastapi pierwsze - hero maluje sie bez konkurencji o pasmo. Start
   * wyciszony (warunek autoplay), klikniecie wlacza dzwiek OD POCZATKU:
   * inaczej pierwsze zdanie nagrania, czyli hak, przepada.
   * Zdarzenia: te same nazwy co VSL na calej flocie, z polem wideo: 'rolka'.
   * ---------------------------------------------------------------------- */
  doc.querySelectorAll('[data-av-reel]').forEach(function (ekran) {
    var przycisk = ekran.querySelector('[data-av-reel-sound]');
    var etykieta = ekran.querySelector('[data-av-reel-label]');
    var spokojnie = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var wideo = null, ramka = null, wstawione = false, wlaczony = false, ruszylo = false;

    function naPlay() {
      ekran.classList.add('is-playing');
      if (ruszylo) return;
      ruszylo = true;
      push({ event: 'avigon_vsl_start', wideo: 'rolka' });
    }

    function wstaw(zDzwiekiem) {
      if (wstawione) return;
      wstawione = true;
      var tytul = ekran.getAttribute('data-title') || 'Nagranie';

      if (ekran.getAttribute('data-src')) {
        wideo = doc.createElement('video');
        wideo.muted = !zDzwiekiem;
        wideo.defaultMuted = !zDzwiekiem;
        if (!zDzwiekiem) wideo.setAttribute('muted', '');
        wideo.setAttribute('playsinline', '');   // bez tego iOS otwiera pelny ekran
        wideo.playsInline = true;
        wideo.loop = !zDzwiekiem;
        wideo.preload = 'auto';
        wideo.setAttribute('title', tytul);
        if (zDzwiekiem) wideo.controls = true;
        wideo.src = ekran.getAttribute('data-src');
        wideo.addEventListener('playing', naPlay);
        ekran.insertBefore(wideo, ekran.firstChild);
        var p = wideo.play();
        // Autoplay zablokowany (iOS w trybie oszczedzania, rozszerzenia):
        // zostaje plakat i przycisk, ktory dziala jak zwykle "odtworz".
        if (p && p.catch) p.catch(function () {});
      } else if (ekran.getAttribute('data-embed')) {
        ramka = doc.createElement('iframe');
        var src = ekran.getAttribute('data-embed');
        ramka.src = zDzwiekiem ? src.replace('muted=true', 'muted=false').replace('loop=true', 'loop=false') : src;
        ramka.title = tytul;
        ramka.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        ramka.allowFullscreen = true;
        // Bez player.js nie wiemy, kiedy ruszy odtwarzanie; plakat chowamy
        // po zaladowaniu ramki, zdarzenia startu dla iframe nie liczymy.
        ramka.addEventListener('load', function () { ekran.classList.add('is-playing'); });
        ekran.insertBefore(ramka, ekran.firstChild);
      }

      // Plan B: po 1,5 s bez startu napis "wlacz dzwiek" jest mylacy.
      window.setTimeout(function () {
        if (!ruszylo && !wlaczony && wideo && etykieta) {
          etykieta.textContent = etykieta.getAttribute('data-play') || etykieta.textContent;
        }
      }, 1500);
    }

    if (spokojnie) {
      // "Ogranicz ruch": nic nie startuje samo, czekamy na klikniecie.
      if (etykieta) etykieta.textContent = etykieta.getAttribute('data-play') || etykieta.textContent;
    } else {
      if (doc.readyState === 'complete') wstaw(false);
      else window.addEventListener('load', function () { wstaw(false); }, { once: true });
      if ('IntersectionObserver' in window) {
        var obs = new IntersectionObserver(function (wpisy) {
          if (wpisy[0].isIntersecting) { obs.disconnect(); wstaw(false); }
        }, { rootMargin: '300px' });
        obs.observe(ekran);
      }
    }

    if (!przycisk) return;
    przycisk.addEventListener('click', function () {
      wlaczony = true;
      push({ event: 'avigon_vsl_dzwiek', wideo: 'rolka' });
      przycisk.classList.add('is-hidden');
      window.setTimeout(function () { if (przycisk.parentNode) przycisk.parentNode.removeChild(przycisk); }, 300);

      if (!wstawione) { wstaw(true); return; }   // klik szybszy niz wstrzykniecie

      if (wideo) {
        // Klikniecie jest gestem uzytkownika, wiec odtwarzanie z dzwiekiem jest dozwolone.
        wideo.muted = false;
        wideo.loop = false;
        wideo.currentTime = 0;
        wideo.controls = true;
        var p = wideo.play();
        if (p && p.catch) p.catch(function () {});
      } else if (ramka) {
        ramka.src = ramka.src.replace('muted=true', 'muted=false').replace('loop=true', 'loop=false');
      }
    });
  });
  /* -------------------------------------------------------------------------
   * Opinie: dwa rzedy przewijane w przeciwne strony (template-parts/testimonials.php).
   *
   * Karty sa juz w HTML z serwera. Tu tylko klonujemy zawartosc kazdego rzedu
   * (klony z aria-hidden i inert - czytnik i Tab widza kazda opinie raz),
   * liczymy czas petli z szerokosci, zeby oba rzedy jechaly z ta sama
   * predkoscia, i wlaczamy animacje klasa .is-ready.
   * "Ogranicz ruch": nic nie klonujemy, rzedy zostaja do przewijania palcem.
   * ---------------------------------------------------------------------- */
  /* "Czytaj wiecej" w opiniach: okno z pelna trescia (wzorzec z sekcji
     [opinie_google] innej strony floty). W karuzeli rozwijanie karty
     przesuwaloby rzad; okno nie. Delegacja na dokument, wiec dziala tez na
     kopiach kart. Tresc wstawiana przez textContent - nigdy jako HTML.
     Pulapka fokusu, Esc, powrot fokusu na przycisk; karuzela stoi, dopoki
     okno jest otwarte. */
  (function () {
    var sekcja = doc.querySelector('[data-av-opinie]');
    if (!sekcja) return;
    var okno = null, ostatni = null;
    var GWIAZDKA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.4l6-.8z"/></svg>';
    var FOKUS = 'a[href]:not([hidden]), button:not([disabled]):not([hidden])';

    function zbuduj() {
      if (okno) return okno;
      okno = doc.createElement('div');
      okno.className = 'av-omodal';
      okno.innerHTML =
        '<div class="av-omodal__tlo" data-av-omodal-zamknij></div>' +
        '<div class="av-omodal__okno" role="dialog" aria-modal="true" aria-labelledby="av-omodal-autor">' +
          '<button type="button" class="av-omodal__zamknij" data-av-omodal-zamknij aria-label="Zamknij">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="M5 5l14 14"/><path d="M19 5 5 19"/></svg>' +
          '</button>' +
          '<div class="av-omodal__glowa">' +
            '<p class="av-omodal__autor" id="av-omodal-autor" data-av-o-autor></p>' +
            '<p class="av-omodal__meta" data-av-o-meta></p>' +
            '<span class="av-omodal__gwiazdki" role="img" data-av-o-gwiazdki></span>' +
          '</div>' +
          '<p class="av-omodal__tresc" data-av-o-tresc></p>' +
          '<div class="av-omodal__stopka">' +
            '<a class="av-btn av-btn--accent" href="#kontakt" data-av-omodal-zamknij data-av-cta="opinia-okno-kontakt">Umów darmową konsultację</a>' +
            '<a class="av-omodal__google" href="#" target="_blank" rel="nofollow noopener" data-av-o-link>Zobacz w Google</a>' +
          '</div>' +
        '</div>';
      doc.body.appendChild(okno);
      okno.addEventListener('click', function (e) {
        // Przejscie do kontaktu tez zamyka okno, zeby nie zaslanialo formularza.
        if (e.target.closest('[data-av-omodal-zamknij]')) zamknij();
      });
      return okno;
    }

    function zamknij() {
      if (!okno || !okno.classList.contains('is-open')) return;
      okno.classList.remove('is-open');
      doc.body.classList.remove('av-omodal-lock');
      sekcja.classList.remove('has-modal');
      if (ostatni) { ostatni.focus(); ostatni = null; }
    }

    function otworz(btn) {
      zbuduj();
      var d = btn.dataset;
      okno.querySelector('[data-av-o-autor]').textContent = d.author || '';
      var meta = okno.querySelector('[data-av-o-meta]');
      meta.textContent = d.meta || '';
      meta.hidden = !d.meta;
      okno.querySelector('[data-av-o-tresc]').textContent = d.text || '';
      var ocena = Math.max(0, Math.min(5, parseInt(d.rating, 10) || 0));
      var gw = okno.querySelector('[data-av-o-gwiazdki]');
      gw.innerHTML = new Array(ocena + 1).join(GWIAZDKA);
      gw.setAttribute('aria-label', 'Ocena ' + ocena + ' na 5');
      // Bez oceny (opinia spoza Google albo reviews.card_stars = false) nic nie
      // pokazujemy - czytnik nie ma slyszec "Ocena 0 na 5" (1.3.0).
      gw.hidden = !ocena;
      var link = okno.querySelector('[data-av-o-link]');
      link.hidden = !d.link;
      if (d.link) link.href = d.link;
      ostatni = btn;
      okno.classList.add('is-open');
      doc.body.classList.add('av-omodal-lock');
      sekcja.classList.add('has-modal');
      okno.querySelector('.av-omodal__zamknij').focus();
    }

    doc.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-av-opinia-open]') : null;
      if (btn) otworz(btn);
    });
    doc.addEventListener('keydown', function (e) {
      if (!okno || !okno.classList.contains('is-open')) return;
      if (e.key === 'Escape') { zamknij(); return; }
      if (e.key !== 'Tab') return;
      var el = okno.querySelector('.av-omodal__okno').querySelectorAll(FOKUS);
      if (!el.length) return;
      var pierwszy = el[0], ostatniEl = el[el.length - 1];
      if (e.shiftKey && doc.activeElement === pierwszy) { e.preventDefault(); ostatniEl.focus(); }
      else if (!e.shiftKey && doc.activeElement === ostatniEl) { e.preventDefault(); pierwszy.focus(); }
    });
  })();

  doc.querySelectorAll('[data-av-opinie]').forEach(function (sekcja) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var PX_NA_S = 32;   // spokojne tempo: da sie czytac w biegu
    var rzedy = sekcja.querySelectorAll('[data-av-orzad]');
    // Klonowanie ~50 kart i pomiar toru dopiero, gdy sekcja jest blisko:
    // przy starcie strony kosztowalo to dlugie zadanie na telefonie.
    kiedyBlisko(sekcja, function () {
    rzedy.forEach(function (rzad) {
      var tor = rzad.querySelector('.av-orzad__tor');
      if (!tor || tor.children.length < 2) return;
      var oryginaly = Array.prototype.slice.call(tor.children);
      oryginaly.forEach(function (li) {
        var kopia = li.cloneNode(true);
        // aria-hidden + tabindex=-1: czytnik i Tab widza kazda opinie raz.
        // Bez inert, zeby "Czytaj wiecej" na kopii dalo sie kliknac mysza.
        kopia.setAttribute('aria-hidden', 'true');
        kopia.querySelectorAll('a,button').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
        kopia.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
        kopia.querySelectorAll('[aria-controls]').forEach(function (el) { el.removeAttribute('aria-controls'); });
        tor.appendChild(kopia);
      });
      rzad.classList.add('is-ready');
      // Pol toru = jeden pelny zestaw kart; tyle przejezdzamy w jednym cyklu.
      // Sekcja ma content-visibility:auto; gdyby przegladarka nie policzyla
      // jeszcze ukladu (szerokosc 0), bierzemy czas z liczby kart (~9 s na karte).
      var szer = tor.scrollWidth / 2;
      var czas = Math.max(40, Math.round(szer > 0 ? szer / PX_NA_S : oryginaly.length * 9));
      // Drugi rzad wolniej: dwa rzedy w identycznym tempie wygladaja jak lustro.
      if (rzad.classList.contains('av-orzad--rev')) czas = Math.round(czas * 1.18);
      rzad.style.setProperty('--av-orzad-czas', czas + 's');
    });
    });
    // Pauza tylko po najechaniu i przy fokusie (CSS). Przycisk "Zatrzymaj"
    // usuniety na prosbe klienta w 1.5.4.
  });
  /* -------------------------------------------------------------------------
   * Adresometr (wyceniarka, template-parts/wyceniarka.php).
   *
   * Cudzy skrypt ~100 KB: wstrzykujemy go dopiero, gdy sekcja jest ~800 px
   * od ekranu, zeby nie konkurowal z hero o LCP i nie wydluzal TBT na starcie.
   * Skrypt sam znajduje punkt montazu po data-adresometr-widget. Gdy
   * przegladarka nie ma IntersectionObserver - laduje po window.load.
   * ---------------------------------------------------------------------- */
  doc.querySelectorAll('[data-av-adresometr]').forEach(function (box) {
    var src = box.getAttribute('data-src');
    if (!src) return;
    var zaladowany = false;
    function laduj() {
      if (zaladowany) return;
      zaladowany = true;
      var s = doc.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { box.classList.add('is-loaded'); };
      /* Rezerwacja wysokosci (min-height w CSS) chroni przed skokiem ukladu,
         ale gdy widzet wyrenderuje sie NIZSZY, zostaje pod nim martwe pole -
         na telefonie bylo to ponad 1000 px pustki miedzy formularzem a tym,
         co jest nizej. Zdejmujemy rezerwacje dopiero wtedy, gdy w pudelku
         naprawde pojawi sie element widzetu (sam onload skryptu za wczesnie:
         mowi, ze plik sie pobral, a nie ze cokolwiek narysowal). */
      var pilnuj = new MutationObserver(function () {
        for (var i = 0; i < box.children.length; i++) {
          var el = box.children[i];
          if (el.tagName === 'SCRIPT') continue;
          if (el.hasAttribute('data-av-adresometr-wait')) continue;
          if (el.getBoundingClientRect().height > 40) {
            box.style.minHeight = '0';
            pilnuj.disconnect();
            return;
          }
        }
      });
      pilnuj.observe(box, { childList: true, subtree: true });
      s.onerror = function () {
        var w = box.querySelector('[data-av-adresometr-wait]');
        if (w) w.textContent = 'Nie udało się załadować wyceniarki. Zadzwoń do nas.';
      };
      box.appendChild(s);
    }
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (wpisy) {
        if (wpisy[0].isIntersecting) { obs.disconnect(); laduj(); }
      }, { rootMargin: '800px 0px' });
      obs.observe(box);
    } else {
      window.addEventListener('load', laduj, { once: true });
    }
  });

  /* -------------------------------------------------------------------------
   * Przygotowanie: slider mieszkanie / dom / dzialka (template-parts/przygotowanie.php).
   *
   * JS tylko przelacza klasy: .is-active na karcie i zakladce, .is-back przy
   * ruchu wstecz (zdjecie odslania sie wtedy od lewej), .is-anim po pierwszym
   * przelaczeniu - bez tego karta animowalaby sie juz przy wejsciu na strone.
   * Zakladki to wzorzec WAI-ARIA tabs: strzalki/Home/End na zakladkach.
   * Palcem: przesuniecie w poziomie > 50 px zmienia karte.
   * ----------------------------------------------------------------------- */
  doc.querySelectorAll('[data-av-prep]').forEach(function (root) {
    var slides = root.querySelectorAll('[data-av-prep-slide]');
    var tabs = root.querySelectorAll('[data-av-prep-tab]');
    if (slides.length < 2) return;

    var tablist = root.querySelector('.av-prep__tabs');
    var bar = root.querySelector('.av-prep__bar');
    var now = root.querySelector('[data-av-prep-now]');
    var progress = root.querySelector('[data-av-prep-progress]');
    var n = slides.length;
    var cur = 0;

    function pad(i) { return (i < 9 ? '0' : '') + (i + 1); }

    function pokaz(i, wstecz, fokus) {
      i = (i + n) % n;
      if (i === cur) return;
      root.classList.add('is-anim');
      root.classList.toggle('is-back', !!wstecz);
      slides[cur].classList.remove('is-active');
      if (tabs[cur]) { tabs[cur].classList.remove('is-active'); tabs[cur].setAttribute('aria-selected', 'false'); tabs[cur].tabIndex = -1; }
      cur = i;
      // Restart animacji na karcie, ktora juz raz byla aktywna.
      void slides[cur].offsetWidth;
      slides[cur].classList.add('is-active');
      if (tabs[cur]) {
        tabs[cur].classList.add('is-active'); tabs[cur].setAttribute('aria-selected', 'true'); tabs[cur].tabIndex = 0;
        if (fokus) tabs[cur].focus();
        // Na telefonie zakladki przewijaja sie w poziomie - aktywna ma byc widoczna.
        if (tablist && tablist.scrollWidth > tablist.clientWidth) {
          tablist.scrollTo({ left: tabs[cur].offsetLeft - 16, behavior: 'smooth' });
        }
      }
      if (now) now.textContent = pad(cur);
      if (progress) progress.style.setProperty('--av-prep-p', ((cur + 1) / n * 100) + '%');
    }

    slides.forEach(function (s, i) {
      s.classList.toggle('is-active', i === 0);
      s.setAttribute('aria-roledescription', 'slajd');
    });
    if (tablist) tablist.hidden = false;
    if (bar) bar.hidden = false;
    root.classList.add('is-ready');

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pokaz(i, i < cur); });
      t.addEventListener('keydown', function (e) {
        var cel = null;
        if (e.key === 'ArrowRight') cel = cur + 1;
        else if (e.key === 'ArrowLeft') cel = cur - 1;
        else if (e.key === 'Home') cel = 0;
        else if (e.key === 'End') cel = n - 1;
        if (cel === null) return;
        e.preventDefault();
        pokaz(cel, cel < cur, true);
      });
    });

    var prev = root.querySelector('[data-av-prep-prev]');
    var next = root.querySelector('[data-av-prep-next]');
    if (prev) prev.addEventListener('click', function () { pokaz(cur - 1, true); });
    if (next) next.addEventListener('click', function () { pokaz(cur + 1, false); });

    var stage = root.querySelector('[data-av-prep-stage]');
    var x0 = null, y0 = 0;
    if (stage) {
      stage.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        x0 = e.clientX; y0 = e.clientY;
      }, { passive: true });
      stage.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) pokaz(dx < 0 ? cur + 1 : cur - 1, dx > 0);
      }, { passive: true });
      stage.addEventListener('pointercancel', function () { x0 = null; }, { passive: true });
    }
  });
  /* -------------------------------------------------------------------------
   * Mini-slider WEWNATRZ karty (template-parts/_mini-slider.php).
   *
   * Kilka ujec tej samej nieruchomosci w jednej karcie sprzedanych. Bez JS
   * zostaje pierwsze ujecie i karta dalej niesie swoja tresc.
   *
   * Zasada, ktorej tu nie wolno zlamac: nieaktywne ujecia stoja na
   * display:none i dopiero pokazanie ich uruchamia pobranie pliku
   * (loading="lazy" + display:none = przegladarka nie pobiera). Dlatego
   * przelaczanie idzie przez klase .is-active, a nie przez opacity.
   *
   * Sasiednie ujecie doladowujemy z wyprzedzeniem: bez tego pierwsze
   * klikniecie strzalki dawalo puste pole na czas pobrania pliku.
   * ----------------------------------------------------------------------- */
  doc.querySelectorAll('[data-av-mini]').forEach(function (root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('.av-mini__slide'));
    if (slides.length < 2) return;

    var prev = root.querySelector('[data-av-mini-prev]');
    var next = root.querySelector('[data-av-mini-next]');
    var teraz = root.querySelector('[data-av-mini-teraz]');
    var status = root.querySelector('[data-av-mini-status]');
    var n = slides.length;
    var cur = 0;

    /* Oddaje ujeciu jego adres. Kolejne ujecia przychodza z serwera BEZ src
       (adres siedzi w data-av-src), wiec dopiero to wywolanie kaze przegladarce
       pobrac plik. Robimy to dla ujecia pokazywanego i dla sasiedniego, zeby
       pierwsze klikniecie nie czekalo na pobranie.
       srcset PRZED src: inaczej przegladarka zdazy pobrac zly kandydat. */
    function dociagnij(i) {
      var s = slides[(i + n) % n];
      if (!s || s.getAttribute('data-av-gotowe')) return;
      var img = s.querySelector('img');
      if (!img) return;
      s.setAttribute('data-av-gotowe', '1');
      var ss = img.getAttribute('data-av-srcset');
      if (ss) { img.setAttribute('srcset', ss); img.removeAttribute('data-av-srcset'); }
      var sr = img.getAttribute('data-av-src');
      if (sr) { img.setAttribute('src', sr); img.removeAttribute('data-av-src'); }
    }

    /* Link lightboxa w ukrytym ujeciu nie moze lapac Tab (fokus na czyms
       niewidocznym). Przelaczamy tabindex razem z aktywnym ujeciem. */
    function fokus(s, tak) {
      var a = s.querySelector('a[data-av-lb]');
      if (!a) return;
      if (tak) a.removeAttribute('tabindex'); else a.setAttribute('tabindex', '-1');
    }

    function pokaz(i) {
      i = (i + n) % n;
      if (i === cur) return;
      slides[cur].classList.remove('is-active');
      slides[cur].setAttribute('aria-hidden', 'true');
      fokus(slides[cur], false);
      cur = i;
      slides[cur].classList.add('is-active');
      slides[cur].removeAttribute('aria-hidden');
      fokus(slides[cur], true);
      if (teraz) teraz.textContent = String(cur + 1);
      // Komunikat dla czytnika ekranu: sama zmiana obrazka nic mu nie mowi.
      if (status) status.textContent = 'Zdjęcie ' + (cur + 1) + ' z ' + n;
      dociagnij(cur + 1);
      dociagnij(cur - 1);
    }

    // Drugie ujecie od razu: pierwsze klikniecie ma byc natychmiastowe.
    dociagnij(1);

    if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); pokaz(cur - 1); });
    if (next) next.addEventListener('click', function (e) { e.preventDefault(); pokaz(cur + 1); });

    /* Palcem po kadrze. Prog 40 px i przewaga poziomu nad pionem, zeby
       przewijanie strony w pionie nie przerzucalo ujec. Slider nadrzedny
       (cala wstega sprzedanych) przewija sie natywnie, wiec gest w poziomie
       na karcie musi byc wyrazny. */
    var stage = root.querySelector('.av-mini__stage');
    var x0 = null, y0 = 0;
    if (stage) {
      stage.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        x0 = e.clientX; y0 = e.clientY;
      }, { passive: true });
      stage.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) pokaz(dx < 0 ? cur + 1 : cur - 1);
      }, { passive: true });
      stage.addEventListener('pointercancel', function () { x0 = null; }, { passive: true });
    }
  });
  /* ---------- Lightbox (sprzedane) ----------
     Przeniesiony z arka-nieruchomosci 1.13.1. Natywny <dialog> z showModal():
     warstwa nad wszystkim, Esc i pulapka fokusu z przegladarki, bez biblioteki.
     Linki [data-av-lb] prowadza do pelnego pliku, wiec bez JS (albo bez
     <dialog>) zdjecie i tak sie otworzy. Okno budujemy dopiero przy pierwszym
     kliknieciu - start strony nic nie placi.

     ROZNICA wobec arki: GRUPY. We wzorcu karta ma kilka ujec (mini-slider),
     wiec lightbox przewija ujecia TEJ karty (data-av-lb-group), a nie
     wszystkich 43 zdjec strony naraz. Link bez grupy tworzy grupe jednoosobowa. */
  (function () {
    var wszystkie = [].slice.call(doc.querySelectorAll('[data-av-lb]'));
    if (!wszystkie.length || typeof HTMLDialogElement !== 'function') return;

    var dlg, img, cap, licz, linki = [], cur = 0, x0 = null, y0 = 0;
    var ikona = function (d) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>';
    };

    function zbuduj() {
      dlg = doc.createElement('dialog');
      dlg.className = 'av-lb';
      dlg.setAttribute('aria-label', 'Galeria sprzedanych nieruchomości');
      // Fokus na samym oknie, nie na przycisku Zamknij (obwodka na krzyzyku
      // przy otwarciu mysza wygladala jak zaznaczenie).
      dlg.autofocus = true;
      dlg.tabIndex = -1;
      dlg.innerHTML =
        '<figure class="av-lb__fig"><img class="av-lb__img" alt="" decoding="async">' +
        '<figcaption class="av-lb__cap"><strong></strong><span class="av-lb__licz"></span></figcaption></figure>' +
        '<button type="button" class="av-lb__btn av-lb__close" aria-label="Zamknij">' + ikona('M6 6l12 12M18 6L6 18') + '</button>' +
        '<button type="button" class="av-lb__btn av-lb__nav av-lb__nav--prev" aria-label="Poprzednie zdjęcie">' + ikona('M15 5l-7 7 7 7') + '</button>' +
        '<button type="button" class="av-lb__btn av-lb__nav av-lb__nav--next" aria-label="Następne zdjęcie">' + ikona('M9 5l7 7-7 7') + '</button>';
      doc.body.appendChild(dlg);
      img  = dlg.querySelector('.av-lb__img');
      cap  = dlg.querySelector('.av-lb__cap strong');
      licz = dlg.querySelector('.av-lb__licz');

      dlg.querySelector('.av-lb__close').addEventListener('click', zamknij);
      dlg.querySelector('.av-lb__nav--prev').addEventListener('click', function () { pokaz(cur - 1); });
      dlg.querySelector('.av-lb__nav--next').addEventListener('click', function () { pokaz(cur + 1); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) zamknij(); });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft')  { e.preventDefault(); pokaz(cur - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); pokaz(cur + 1); }
      });
      dlg.addEventListener('close', function () { doc.documentElement.classList.remove('av-lb-open'); });

      dlg.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        x0 = e.clientX; y0 = e.clientY;
      }, { passive: true });
      dlg.addEventListener('pointerup', function (e) {
        if (x0 === null) return;
        var dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) pokaz(dx < 0 ? cur + 1 : cur - 1);
      }, { passive: true });
      dlg.addEventListener('pointercancel', function () { x0 = null; }, { passive: true });
    }

    function ustaw(el, a) {
      var set = a.getAttribute('data-av-lb-srcset');
      if (set) { el.sizes = '100vw'; el.srcset = set; } else { el.removeAttribute('srcset'); }
      el.src = a.href;
    }

    function pokaz(i) {
      var n = linki.length;
      cur = (i + n) % n;
      var a = linki[cur];
      dlg.classList.add('is-zmiana');
      ustaw(img, a);
      // alt z miniatury; ukryte ujecie ma img bez src, ale alt jest zawsze.
      img.alt = (a.querySelector('img') || {}).alt || '';
      cap.textContent = a.getAttribute('data-av-lb-caption') || '';
      licz.textContent = n > 1 ? (cur + 1) + ' / ' + n : '';
      // Jedno ujecie w grupie: strzalki nie maja dokad prowadzic.
      dlg.classList.toggle('is-jedno', n < 2);
      var gotowe = function () { dlg.classList.remove('is-zmiana'); };
      if (img.complete) gotowe(); else { img.onload = gotowe; img.onerror = gotowe; }
      if (n > 1) [cur + 1, cur - 1].forEach(function (j) { ustaw(new Image(), linki[(j + n) % n]); });
    }

    function zamknij() { if (dlg && dlg.open) dlg.close(); }

    wszystkie.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // nowa karta: po staremu
        e.preventDefault();
        var g = a.getAttribute('data-av-lb-group');
        linki = g ? wszystkie.filter(function (x) { return x.getAttribute('data-av-lb-group') === g; }) : [a];
        if (!dlg) zbuduj();
        pokaz(linki.indexOf(a));
        doc.documentElement.classList.add('av-lb-open');
        dlg.showModal();
      });
    });
  })();
  /* ---------- Filmy: telewizor + kafle (template-parts/filmy.php) ----------
     Ekran pokazuje jeden film, kafle pozostale. Wezel .av-film (plakat + dane
     w data-*) przenosimy miedzy ekranem a kaflem w calosci, wiec plakat z
     srcsetem zostaje nietkniety.

     - klikniecie kafla: jego film idzie na ekran i startuje Z DZWIEKIEM
       (uzytkownik sam wybral), film z ekranu wraca na miejsce kafla;
     - koniec filmu: na ekran wchodzi nastepny w kolejce (rotacja, a nie
       ping-pong dwoch pierwszych - stary film idzie na KONIEC kafli);
     - komputer: gdy sekcja zbliza sie do ekranu, pierwszy film rusza bez
       dzwieku; "Wlacz dzwiek" odtwarza go od poczatku z dzwiekiem.
       Telefon, oszczedzanie danych i ograniczony ruch: nic nie rusza samo,
       tylko po dotknieciu (piec nagran z drona to dziesiatki MB).
     - <video> powstaje dopiero przy odtwarzaniu; poza ekranem pauza. */
  doc.querySelectorAll('[data-av-filmy]').forEach(function (root) {
    var ekran = root.querySelector('[data-av-filmy-ekran]');
    var play  = root.querySelector('[data-av-filmy-play]');
    var kafle = [].slice.call(root.querySelectorAll('[data-av-filmy-kafel]'));
    if (!ekran) return;

    var mm = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
    var oszczedzaj = !!(navigator.connection && navigator.connection.saveData);
    // av-podglad: podglad Customizera - nic nie startuje samo (inc/filmy.php).
    var auto = mm('(min-width: 1041px)') && !mm('(prefers-reduced-motion: reduce)') && !oszczedzaj &&
               !doc.body.classList.contains('av-podglad');
    // chceDzwiek: uzytkownik raz wlaczyl dzwiek albo kliknal kafel - kolejne filmy
    // z rotacji tez ida z dzwiekiem, a nie wracaja do wyciszenia.
    // pauzaNasza: film zatrzymany PRZEZ NAS przy wyjsciu z sekcji. Po powrocie
    // wznawiamy tylko taki - pauzy z przycisku uzytkownika nie ruszamy.
    var widoczny = false, zaczety = false, chceDzwiek = false, pauzaNasza = false;

    var dzwiek = doc.createElement('button');
    dzwiek.type = 'button';
    dzwiek.className = 'av-tv__dzwiek';
    dzwiek.hidden = true;
    dzwiek.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.5v5a1.4 1.4 0 0 0 1.4 1.4h2.1L13 19.8V4.2L7.5 8.1H5.4A1.4 1.4 0 0 0 4 9.5Z"/><path d="M16.5 9.2a4 4 0 0 1 0 5.6"/></svg><span>Włącz dźwięk</span>';
    ekran.appendChild(dzwiek);

    function film() { return ekran.querySelector('.av-film'); }
    function tytul(f) { return (f && f.getAttribute('data-title')) || ''; }

    function wyczysc(f) {
      if (!f) return;
      [].slice.call(f.querySelectorAll('video, iframe')).forEach(function (el) {
        if (el.pause) el.pause();
        el.remove();
      });
    }

    function etykiety() {
      if (play) play.setAttribute('aria-label', 'Odtwórz film: ' + tytul(film()));
      kafle.forEach(function (k) {
        k.setAttribute('aria-label', 'Pokaż na ekranie: ' + tytul(k.querySelector('.av-film')));
      });
    }

    function odtworz(zDzwiekiem) {
      var f = film();
      if (!f) return;
      zaczety = true;
      var v = f.querySelector('video');
      if (!v && !f.querySelector('iframe')) {
        var src = f.getAttribute('data-src'), emb = f.getAttribute('data-embed');
        if (src) {
          v = doc.createElement('video');
          v.playsInline = true;
          v.preload = 'auto';
          var pl = f.querySelector('img');
          if (pl && (pl.currentSrc || pl.src)) v.poster = pl.currentSrc || pl.src;
          v.src = src;
          v.addEventListener('ended', nastepny);
          f.appendChild(v);
        } else if (emb) {
          var ifr = doc.createElement('iframe');
          ifr.src = emb;
          ifr.title = tytul(f);
          ifr.allow = 'autoplay; fullscreen; picture-in-picture';
          ifr.setAttribute('allowfullscreen', '');
          ifr.loading = 'lazy';
          f.appendChild(ifr);
          ekran.classList.add('is-gra');
          return;
        }
      }
      if (!v) return;
      if (zDzwiekiem) chceDzwiek = true;
      v.muted = !zDzwiekiem;
      v.controls = !!zDzwiekiem;
      if (zDzwiekiem) v.currentTime = 0;
      dzwiek.hidden = !!zDzwiekiem;
      ekran.classList.add('is-gra');
      var p = v.play();
      // Przegladarka moze odmowic odtwarzania (np. tryb oszczedzania baterii):
      // wracamy do plakatu z przyciskiem, nic nie zostaje zawieszone.
      if (p && p.catch) p.catch(function () { ekran.classList.remove('is-gra'); dzwiek.hidden = true; });
    }

    function wejdz(f) {
      f.classList.remove('is-wchodzi'); void f.offsetWidth; f.classList.add('is-wchodzi');
    }

    // Klikniety kafel <-> ekran.
    function zamien(kafel, zDzwiekiem) {
      var stary = film(), nowy = kafel.querySelector('.av-film');
      if (!stary || !nowy) return;
      wyczysc(stary);
      kafel.insertBefore(stary, kafel.firstChild);
      ekran.insertBefore(nowy, ekran.firstChild);
      wejdz(nowy); wejdz(stary);
      etykiety();
      odtworz(zDzwiekiem);
    }

    // Koniec filmu: pierwszy kafel na ekran, stary film na KONIEC kafli.
    function nastepny() {
      if (!kafle.length) { var v = ekran.querySelector('video'); if (v) { v.currentTime = 0; v.play(); } return; }
      var stary = film();
      var filmy = kafle.map(function (k) { return k.querySelector('.av-film'); });
      wyczysc(stary);
      ekran.insertBefore(filmy[0], ekran.firstChild);
      var kolejka = filmy.slice(1).concat([stary]);
      kafle.forEach(function (k, i) { k.insertBefore(kolejka[i], k.firstChild); });
      wejdz(filmy[0]);
      etykiety();
      odtworz(chceDzwiek);
    }

    if (play) play.addEventListener('click', function () { odtworz(true); });
    dzwiek.addEventListener('click', function () { odtworz(true); });
    kafle.forEach(function (k) {
      k.addEventListener('click', function () { zamien(k, true); });
    });

    // Start bez dzwieku przy zblizeniu sekcji (tylko komputer) i pauza poza ekranem.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (wpisy) {
        widoczny = wpisy[0].isIntersecting;
        var v = ekran.querySelector('video');
        if (widoczny) {
          if (!zaczety && auto) odtworz(false);
          else if (v && v.paused && pauzaNasza && !v.ended) { pauzaNasza = false; v.play().catch(function () {}); }
        } else if (v && !v.paused) {
          pauzaNasza = true;
          v.pause();
        }
      }, { rootMargin: '150px 0px' }).observe(ekran);
    }
  });
  /* ---------- Tlo wideo w sekcji Zespol (template-parts/zespol.php) ----------
     Zapetlone nagranie jako tlo, BEZ DZWIEKU, na kazdej szerokosci (1.2.1).
     <video> powstaje z zapasem 600 px przed sekcja, zeby przy przewijaniu
     nagranie juz gralo, a nie dopiero sie wczytywalo. Oszczedzanie danych /
     ograniczony ruch / zablokowane autoodtwarzanie - przycisk odtwarzania.
     Poza ekranem pauza, po powrocie wznawia (tylko gdy to my zatrzymalismy). */
  doc.querySelectorAll('[data-av-tlo-wideo]').forEach(function (tlo) {
    var start = tlo.querySelector('[data-av-tlo-start]');
    var mm = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
    var auto = !mm('(prefers-reduced-motion: reduce)') &&
               !(navigator.connection && navigator.connection.saveData) &&
               !doc.body.classList.contains('av-podglad');
    var v = null, nasza = false;
    if (auto) tlo.classList.add('is-auto');

    function wideo() {
      if (v) return v;
      v = doc.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.disablePictureInPicture = true;
      v.src = tlo.getAttribute('data-src');
      v.addEventListener('playing', function () { tlo.classList.add('is-gra'); });
      tlo.insertBefore(v, tlo.firstChild);
      return v;
    }
    function graj() { var p = wideo().play(); if (p && p.catch) p.catch(function () { tlo.classList.remove('is-auto'); }); }

    if (start) start.addEventListener('click', graj);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (w) {
        if (w[0].isIntersecting) {
          if (!v && auto) graj();
          else if (v && v.paused && nasza) { nasza = false; v.play().catch(function () {}); }
        } else if (v && !v.paused) { nasza = true; v.pause(); }
      }, { rootMargin: '600px 0px' }).observe(tlo);
    } else if (auto) graj();
  });
})();

/* ---------- Animacje wejscia (Carbon 1.1.0, wzor: investpartner-cieszyn 1.1.0) ----------
   Klasa .av-anim na <html> wlacza ukrycie w CSS dopiero, gdy ten kod ruszy:
   bez JS i przy "ogranicz ruch" wszystko jest widoczne od razu. Hero i
   formularze sa poza lista celowo - LCP i pierwszy ekran nie czekaja na nic. */
(function () {
  'use strict';
  var doc = document;
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var SEL = [
    '.av-about__copy', '.av-about__side', '.av-minicard',
    '#porownanie .av-shead', '.av-cmp__thead', '.av-cmp__row',
    '.av-zespol__copy',
    '#dlaczego-my .av-shead', '.av-why__media', '.av-why__item',
    '.av-process__intro', '.av-steps__item',
    '.av-parallax',
    '.av-consult__media', '.av-consult__copy',
    '#gwarancje .av-shead', '.av-guarantee__item',
    '#opinie .av-shead',
    '#faq .av-shead', '.av-faq__item',
    '.av-contact__copy', '.av-seotext .av-shead', '.av-seotext__grid > *'
  ].join(',');

  var els = Array.prototype.slice.call(doc.querySelectorAll(SEL));
  if (!els.length) return;
  doc.documentElement.classList.add('av-anim');

  // Opoznienie liczone w obrebie rodzica: kafle w siatce wchodza po kolei,
  // ale kazda sekcja zaczyna od zera, a nie od numeru elementu na stronie.
  els.forEach(function (el) {
    var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
    el.style.setProperty('--av-d', Math.min(sib, 6) * 90 + 'ms');
    // Przerywnik nie znika (to zdjecie z CTA) - animujemy samo przyblizenie.
    if (!el.classList.contains('av-parallax')) el.setAttribute('data-av-in', '');
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) { io.observe(el); });

  // Skok kotwica (menu, CTA) omija przewijanie - pokaz wszystko nad celem od razu.
  window.addEventListener('hashchange', function () {
    els.forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
    });
  });
})();

/* ---------- Ruch 1.2.0 (wzor: freedom-michal-brodniewski 1.8.8) ----------
   Liczniki w hero, naglowki sekcji spod maski, stos krokow z glebia, przechyl
   kafli za kursorem i skala fali na glownych CTA. Kazdy efekt wylaczony przy
   "ogranicz ruch"; style w main.css ("CARBON ESTATE 1.2.0") i critical.css
   (liczniki). Odczyt pozycji przed zapisem, zapis do stylu tylko przy zmianie,
   przeliczanie w requestAnimationFrame. */
(function () {
  'use strict';
  var doc = document;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduceMotion) return;
  var myszFine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  /* 1. Liczniki: liczby z av_count_html() licza od zera do wartosci z configu,
        gdy wjada w pole widzenia (raz na wizyte). W HTML-u stoi wartosc koncowa,
        wiec bez JS widac prawdziwa liczbe. Szerokosc liczby blokujemy na koncowej
        PRZED cofnieciem do zera, i to dopiero po zaladowaniu fontow: inaczej
        rosnace cyfry przesuwalyby jednostke i sasiednie elementy (CLS). */
  (function () {
    var liczby = Array.prototype.slice.call(doc.querySelectorAll('[data-av-count]'));
    if (!liczby.length || !('IntersectionObserver' in window)) return;

    var CZAS = 2000;   // ms, jednakowo dla 3 i dla 700

    function format(v, miejsc, grupuj) {
      var s = v.toFixed(miejsc).split('.');
      var calk = grupuj ? s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s[0];
      return calk + (miejsc ? ',' + s[1] : '');
    }

    function licz(el) {
      var cel = parseFloat(el.getAttribute('data-av-count'));
      var miejsc = parseInt(el.getAttribute('data-decimals'), 10) || 0;
      var grupuj = el.hasAttribute('data-group');
      var koniec = el.getAttribute('data-final');
      var box = el.closest('.av-count');
      var t0 = null;
      function krok(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / CZAS);
        var e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);   // easeOutExpo: szybki start, dlugie dojscie
        el.textContent = format(cel * e, miejsc, grupuj);
        if (p < 1) { window.requestAnimationFrame(krok); return; }
        el.textContent = koniec;
        if (box) box.classList.add('is-done');
      }
      window.requestAnimationFrame(krok);
    }

    function start() {
      var io = new IntersectionObserver(function (wpisy) {
        wpisy.forEach(function (w) {
          if (!w.isIntersecting) return;
          io.unobserve(w.target);
          licz(w.target);
        });
      }, { threshold: 0.6 });

      liczby.forEach(function (el) {
        el.setAttribute('data-final', el.textContent);
        el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px';
        el.textContent = format(0, parseInt(el.getAttribute('data-decimals'), 10) || 0, el.hasAttribute('data-group'));
        io.observe(el);
      });
    }

    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(start);
    else start();
  })();

  /* 2. Naglowki sekcji: tniemy H2 na slowa w maskach i uruchamiamy wjazd, gdy
        naglowek wejdzie w pole widzenia. Ciecie idzie po wezlach tekstowych, wiec
        znaczniki w srodku (czerwone wyroznienie .av-accent, <br>) zostaja.
        Stan ukryty wlacza dopiero klasa .av-rv-h dodawana tutaj. */
  (function () {
    if (!('IntersectionObserver' in window)) return;
    var naglowki = Array.prototype.slice.call(doc.querySelectorAll('#av-main .av-h2'));
    if (!naglowki.length) return;

    function tnij(wezel, licznik) {
      Array.prototype.slice.call(wezel.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (kawalek) {
            if (!kawalek) return;
            if (/^\s+$/.test(kawalek)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var maska = doc.createElement('span');
            var slowo = doc.createElement('span');
            maska.className = 'av-rv';
            slowo.className = 'av-rv__in';
            slowo.textContent = kawalek;
            slowo.style.setProperty('--i', licznik.i++);
            maska.appendChild(slowo);
            frag.appendChild(maska);
          });
          wezel.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('av-rv')) {
          tnij(n, licznik);
        }
      });
    }

    var io = new IntersectionObserver(function (wpisy) {
      wpisy.forEach(function (w) {
        if (!w.isIntersecting) return;
        io.unobserve(w.target);
        w.target.classList.add('is-in');
      });
    }, { threshold: 0.35, rootMargin: '0px 0px -8% 0px' });

    naglowki.forEach(function (h) {
      tnij(h, { i: 0 });
      h.classList.add('av-rv-h');
      io.observe(h);
    });

    // Skok kotwica (menu, CTA) omija przewijanie - naglowki nad celem od razu.
    window.addEventListener('hashchange', function () {
      naglowki.forEach(function (h) {
        if (h.getBoundingClientRect().top < window.innerHeight) h.classList.add('is-in');
      });
    });
  })();

  /* 3. Stos krokow "Jak dzialamy": karty sa sticky (CSS), tu --q kazdej karty,
        czyli jaka czesc jej wysokosci przykryla juz nastepna (0..1). CSS
        zmniejsza przykryta karte od gornej krawedzi i przyciemnia ja. */
  (function () {
    var stos = doc.querySelector('.av-steps');
    if (!stos) return;
    var karty = Array.prototype.slice.call(stos.children);
    if (karty.length < 2) return;
    stos.classList.add('is-stos');
    var stare = karty.map(function () { return -1; }), czeka = false;
    var licz = function () {
      czeka = false;
      var r = stos.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var pomiary = [];
      for (var i = 0; i < karty.length - 1; i++) {
        var a = karty[i].getBoundingClientRect().top;
        var b = karty[i + 1].getBoundingClientRect().top;
        var h = karty[i].offsetHeight;
        var odstep = (parseFloat(getComputedStyle(karty[i + 1]).top) - parseFloat(getComputedStyle(karty[i]).top)) || 18;
        var q = (a + h - b) / Math.max(1, h - odstep);
        pomiary.push(Math.round(Math.max(0, Math.min(1, q)) * 100) / 100);
      }
      pomiary.forEach(function (q, i) {
        if (q === stare[i]) return;
        stare[i] = q;
        karty[i].style.setProperty('--q', q);
      });
    };
    var zaplanuj = function () { if (!czeka) { czeka = true; window.requestAnimationFrame(licz); } };
    window.addEventListener('scroll', zaplanuj, { passive: true });
    window.addEventListener('resize', zaplanuj, { passive: true });
    zaplanuj();
  })();

  /* 4. Przechyl 3D za kursorem z odblaskiem: tylko mysz/gladzik, kafle
        "Dlaczego my" i "Standardy". Kat liczony z rozmiaru karty: krawedz
        odchyla sie najwyzej o WYCH px (i nie wiecej niz MAXK stopni), wiec
        szeroki i waski kafel ruszaja sie tak samo subtelnie.
        Kafle maja tez wejscie przy przewijaniu (data-av-in), ktore trzyma
        transform:none z wyzsza specyficznoscia. Przy pierwszym ruchu kursora
        po zakonczonym wejsciu zdejmujemy data-av-in - kafel jest juz na
        miejscu, a transform przejmuje przechyl. W trakcie wejscia przechyl czeka. */
  (function () {
    if (!myszFine) return;
    var WYCH = 5, MAXK = 3;
    var kat = function (px) {
      return px > 0 ? Math.min(MAXK, Math.asin(Math.min(1, 2 * WYCH / px)) * 180 / Math.PI) : 0;
    };
    doc.querySelectorAll('#dlaczego-my .av-why__item, #gwarancje .av-guarantee__item').forEach(function (el) {
      if (el.classList.contains('av-tilt')) return;
      el.classList.add('av-tilt');
      var blask = doc.createElement('span');
      blask.className = 'av-blask';
      blask.setAttribute('aria-hidden', 'true');
      el.appendChild(blask);
      var ramka = null, ostatni = null;
      var gotowy = function () {
        if (!el.hasAttribute('data-av-in')) return true;
        if (!el.classList.contains('is-in') || getComputedStyle(el).opacity !== '1') return false;
        el.removeAttribute('data-av-in');
        return true;
      };
      var ustaw = function () {
        ramka = null;
        if (!ostatni) return;
        var b = el.getBoundingClientRect();
        var x = (ostatni.clientX - b.left) / b.width, y = (ostatni.clientY - b.top) / b.height;
        // (0.5 - y) jest w [-0.5, 0.5], wiec * 2 daje pelne +/- kat.
        el.style.setProperty('--rx', ((0.5 - y) * 2 * kat(b.height)).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * 2 * kat(b.width)).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      };
      el.addEventListener('pointermove', function (e) {
        if (!gotowy()) return;
        ostatni = e;
        el.classList.add('is-tilt');
        if (!ramka) ramka = window.requestAnimationFrame(ustaw);
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        ostatni = null;
        el.classList.remove('is-tilt');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      }, { passive: true });
    });
  })();

  /* 5. Fala na CTA: fala wokol .av-btn--puls rosnie transformem scale, wiec przy
        jednej skali na szerokim przycisku odchodzilaby daleko na boki, a ledwo
        w pionie. Liczymy skale X/Y z rozmiaru przycisku tak, zeby fala odeszla
        o ODLOT px z kazdej strony, i przeliczamy przy zmianie rozmiaru. */
  (function () {
    if (!('ResizeObserver' in window)) return;
    var ODLOT = 12;
    var ro = new ResizeObserver(function (wpisy) {
      wpisy.forEach(function (w) {
        var b = w.borderBoxSize && w.borderBoxSize[0];
        var szer = b ? b.inlineSize : w.target.offsetWidth;
        var wys = b ? b.blockSize : w.target.offsetHeight;
        if (!szer || !wys) return;   // ukryty (np. "Kontakt" w naglowku na telefonie)
        w.target.style.setProperty('--av-puls-sx', (1 + 2 * ODLOT / szer).toFixed(3));
        w.target.style.setProperty('--av-puls-sy', (1 + 2 * ODLOT / wys).toFixed(3));
      });
    });
    doc.querySelectorAll('.av-btn--puls').forEach(function (b) { ro.observe(b); });
  })();
})();

/* ---------- Przerywnik: zywa panorama (1.3.0) ----------
   Petla z Higgsfield nad zdjeciem przerywnika. Adres filmu podstawiamy dopiero,
   gdy sekcja zbliza sie do ekranu (PSI nie przewija, wiec go nie pobiera),
   i tylko tam, gdzie film widac: desktop, bez "ogranicz ruch", bez trybu
   oszczedzania danych i wolnego laczenia. Obserwujemy SEKCJE, nie film -
   warstwa filmu bywa position:fixed i "przecinalaby" ekran zawsze. Poza
   ekranem pauza, zeby nie mielic procesora. */
(function () {
  'use strict';
  var v = document.querySelector('[data-av-loop]');
  if (!v || !window.matchMedia || !('IntersectionObserver' in window)) return;
  if (!window.matchMedia('(min-width: 1041px)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var lacze = navigator.connection;
  if (lacze && (lacze.saveData || /(^|-)2g$/.test(lacze.effectiveType || ''))) return;

  var sekcja = v.closest('.av-parallax') || v.parentNode;
  var wczytany = false;
  v.addEventListener('playing', function () { v.classList.add('is-gra'); });

  new IntersectionObserver(function (wpisy) {
    if (wpisy[0].isIntersecting) {
      if (!wczytany) { wczytany = true; v.src = v.getAttribute('data-src'); }
      var p = v.play();
      if (p && p.catch) p.catch(function () {});   // autoplay zablokowany: zostaje zdjecie
    } else if (!v.paused) {
      v.pause();
    }
  }, { rootMargin: '300px 0px' }).observe(sekcja);
})();
