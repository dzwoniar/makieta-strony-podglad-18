/**
 * Stronicowanie list w trybie AJAX.
 *
 * Sekcje oznaczone atrybutem [data-ajax="1"] przeładowują się bez odświeżania strony:
 * - GET pod adres z linku stronicowania (niesie już `offset_<cid>` oraz `cid`)
 * - wysyłamy nagłówek X-Asariplug-List-Ajax (tryb 1 - serwer zwraca tylko sekcję, tryb 2 - pełną stronę)
 * - z odpowiedzi wycinana jest sekcja #cid-... i podmieniana w DOM
 * - adres w pasku przeglądarki jest aktualizowany, a "wstecz"/"dalej" przywraca właściwą stronę listy
 * - bez JS lub bez [data-ajax] działa klasyczne stronicowanie z przeładowaniem.
 */
(function () {
	'use strict';

	if (!window.fetch || !window.DOMParser || !window.history || !history.pushState)
		return; // stare przeglądarki -> przeładowanie strony

	var SECTION_SELECTOR = '.widget-offers[data-ajax="1"]';
	var LINK_SELECTOR = SECTION_SELECTOR + ' .pagination a';
	var LOAD_TIMEOUT = 7000; // po tym czasie rezygnujemy z AJAX i przechodzimy klasycznie
	var SETTLE_DELAY = 400; // cisza w przewijaniu, po której blokada menu czeka już tylko na gest
	var SCROLL_GAP = 15; // odstęp nad listą po przewinięciu (px)

	var swapped = false; // czy wykonano choć jedną podmianę (decyduje o oznaczeniu wpisu wyjściowego)
	var lastUrl = window.location.href; // adres, dla którego mamy aktualnie wyświetloną treść
	var pending = null; // bieżące żądanie AJAX (dopuszczamy tylko jedno naraz)

	function cssEscape(s) {
		return (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
	}

	function findSection(root, cid) {
		return root.querySelector('#cid-' + cssEscape(cid));
	}

	// sekcja właściwa dla adresu: wg `cid` z adresu, inaczej pierwsza lista na stronie
	// (zgodnie z obsługą samego `offset` po stronie serwera)
	function sectionForUrl(url) {
		var cid = null;
		try { cid = new URL(url, window.location.href).searchParams.get('cid'); } catch (e) {}

		return (cid ? document.getElementById('cid-' + cid) : document.querySelector(SECTION_SELECTOR));
	}

	// Blokada wysuwanego menu. Motyw pokazuje je przy przewinięciu w górę, a podmiana strony
	// listy właśnie tak wygląda (z okolic stronicowania wracamy na początek listy).
	function suppressSlidingMenu() {
		var els = document.querySelectorAll('[class*="sliding" i]');
		if (!els.length) return;

		var observers = [];
		Array.prototype.forEach.call(els, function (el) {

			el.classList.remove('visible'); // stan docelowy: schowane (a nie zamrożone jak jest)

			var snap = el.className;
			var mo = new MutationObserver(function () {
				if (el.className !== snap) el.className = snap;
			});
			mo.observe(el, { attributes: true, attributeFilter: ['class'] });
			observers.push(mo);
		});

		var released = false;
		var quiet = null;

		function release() {
			if (released) return;
			released = true;
			window.clearTimeout(quiet);
			observers.forEach(function (mo) { mo.disconnect(); });
			window.removeEventListener('scroll', settle);
			window.removeEventListener('wheel', release);
			window.removeEventListener('touchmove', release);
			window.removeEventListener('keydown', release);
		}

		// Gestów użytkownika nasłuchujemy dopiero, gdy przewijanie się uspokoi - po podmianie
		// układ strony jeszcze się przesuwa (doładowywane zdjęcia, inicjalizacja slajderów),
		// a każde takie przesunięcie wygląda dla motywu jak przewinięcie w górę.
		function arm() {
			if (released) return;
			window.removeEventListener('scroll', settle);
			window.addEventListener('wheel', release, { once: true, passive: true });
			window.addEventListener('touchmove', release, { once: true, passive: true });
			window.addEventListener('keydown', release, { once: true });
		}

		function settle() {
			window.clearTimeout(quiet);
			quiet = window.setTimeout(arm, SETTLE_DELAY);
		}

		window.addEventListener('scroll', settle, { passive: true });
		settle();

		setTimeout(release, 8000);
	}

	// ponowne uruchomienie skryptów inline z podmienionej sekcji
	function runScripts(container) {
		var scripts = container.querySelectorAll('script');
		Array.prototype.forEach.call(scripts, function (old) {
			var s = document.createElement('script');
			if (old.src) s.src = old.src;
			else s.textContent = old.textContent;
			old.parentNode.replaceChild(s, old);
		});
	}

	// Przełącznik położenia strzałek slajdera (jak owlCarousels_start)
	function ctrlSwitch($sliders) {

		$sliders.each(function () {
			var $s = window.jQuery(this);

			if (Math.round($s.width()) < 640)
				$s.addClass('_ctrl-h').removeClass('_ctrl-v');
			else
				$s.addClass('_ctrl-v').removeClass('_ctrl-h');
		});
	}

	var ctrlResizeBound = false;

	function bindCtrlResize() {

		if (ctrlResizeBound) return;
		ctrlResizeBound = true;

		window.addEventListener('resize', function () {
			var $ = window.jQuery;
			if ($) ctrlSwitch($('.widget-offers ._slider.owl-loaded'));
		}, { passive: true });
	}

	// Mini-galerie w kartach ofert (owl) - opcje jak w inc-investments-table/script.js.
	// Pomijamy slajdery już uruchomione, więc motyw przejmujący zdarzenie 'asariplug:list-rendered'
	// ma pierwszeństwo, a tu trafiają tylko te, których nikt nie zainicjował.
	function slidersInit(section) {

		var $ = window.jQuery;
		if (!$ || !$.fn || !$.fn.owlCarousel)
			return;

		var $sliders = $(section).find('.image._slider:not(.owl-loaded)');
		if (!$sliders.length)
			return;

		// atrybuty slajdera wypisuje tylko pierwsza karta w liście ($count w inc_offer.php),
		// więc pozostałe uruchamiamy na jej ustawieniach
		var $first = $sliders.filter('[data-type="list-slider"]').first();
		if (!$first.length)
			$first = $sliders.first();
		var $started = $([]);

		$sliders.each(function () {
			var $s = $(this);

			$s.addClass('owl-carousel');

			// pojedyncze zdjęcie (lub brak) - bez slajdera; liczymy same zdjęcia, bo wszystkie
			// trafiają do kodu strony od razu (loading="lazy" opóźnia tylko ich pobranie)
			if ($s.children('img').length < 2) {
				$s.addClass('disabled');
				return true;
			}

			$started = $started.add($s);

			$s.owlCarousel({
				items: 1,
				autoplay: !!$first.data('auto'),
				autoplayTimeout: $first.data('auto-time') || 5000,
				loop: !!$first.data('loop'),
				rewind: !!$first.data('rewind'),
				lazyLoad: true,
				lazyLoadEager: false,
				center: false,
				autoHeight: false,
				autoWidth: false,
				mouseDrag: !!$first.data('mouse-drag'),
				touchDrag: true,
				nav: !!$first.data('controls'),
				navText: ['', ''],
				dots: !!$first.data('nav'),
				checkVisible: false
			});
		});

		ctrlSwitch($started);
		bindCtrlResize();
	}

	// Przyciski "schowka" (ulubione) w podmienionych kartach. Sekcja jest świeża, więc przyciski
	// nie mają jeszcze żadnej obsługi; oznaczamy je, by nie podpiąć jej dwa razy.
	function bookmarksInit(section) {

		var $ = window.jQuery;
		if (!$ || !$.fn)
			return;

		$(section).find('.bookmark:not([data-asariplug-bm])').each(function () {

			var $button = $(this).attr('data-asariplug-bm', '1');

			$button.on('click', function (evt) {
				evt.preventDefault();

				var $thisBtn = $(this),
					oid = $thisBtn.attr('data-oid'),
					added = ($thisBtn.attr('data-bookmark-state') == 1);

				if (!added)
					$thisBtn.addClass('adding');

				$.getJSON('/?asariajax=bask_sw&oid=' + oid, { v: oid }, function (response) {

					if (!response) return;

					var hintAdd = (added ? $thisBtn.attr('data-bookmark-hint') : $thisBtn.attr('title')),
						hintRemove = (added ? $thisBtn.attr('title') : $thisBtn.attr('data-bookmark-hint'));

					if (response.inbasket == 1) {
						$thisBtn.attr('data-bookmark-state', 1).addClass('added')
							.removeClass('far').addClass('fas')
							.attr('title', hintRemove).attr('data-bookmark-hint', hintAdd);

						setTimeout(function () {
							$thisBtn.removeClass('adding');
						}, 1500);

					} else
						$thisBtn.attr('data-bookmark-state', 0).removeClass('added')
							.removeClass('fas').addClass('far')
							.attr('title', hintAdd).attr('data-bookmark-hint', hintRemove);

					$('.asariplug_widget_basket > a > span.asariplug_basket_num').text(response.basknum);
				});
			});
		});
	}

	function afterRender(section, scroll) {

		runScripts(section);
		section.dispatchEvent(new CustomEvent('asariplug:list-rendered', { bubbles: true, detail: { section: section } }));
		slidersInit(section);
		bookmarksInit(section);

		if (scroll)
			scrollToSection(section);
	}

	// przewinięcie jak przy przeładowaniu (asariplug_widget_scrolltolist)
	function scrollToSection(section) {

		requestAnimationFrame(function () {
			suppressSlidingMenu();

			var top = section.getBoundingClientRect().top + window.pageYOffset - SCROLL_GAP;
			window.scrollTo({ top: ((top > 0) ? top : 0), behavior: 'auto' });
		});
	}

	// pobranie i podmiana sekcji; push = true dopisuje wpis do historii,
	// onFail przejmuje obsługę niepowodzenia (domyślnie: klasyczne przejście pod adres)
	function load(section, url, push, scroll, onFail) {

		var cid = section.id.replace(/^cid-/, '');

		function fail() {
			if (onFail) onFail();
			else if (push) window.location.href = url;
		}

		// jedno żądanie naraz - szybkie klikanie (lub "wstecz") nie mnoży równoległych pobrań
		if (pending)
			pending.abort();

		var ctrl = (window.AbortController ? new AbortController() : null);
		var timedOut = false;

		pending = ctrl;

		var timer = window.setTimeout(function () {
			timedOut = true;
			if (ctrl) ctrl.abort();
		}, LOAD_TIMEOUT);

		section.classList.add('is-loading');

		var opts = {
			credentials: 'same-origin',
			headers: { 'X-Requested-With': 'XMLHttpRequest', 'X-Asariplug-List-Ajax': cid }
		};
		if (ctrl) opts.signal = ctrl.signal;

		fetch(url, opts)
		.then(function (r) { return r.text(); })
		.then(function (html) {
			window.clearTimeout(timer);
			if (pending === ctrl) pending = null;

			var doc = new DOMParser().parseFromString(html, 'text/html');
			var fresh = findSection(doc, cid);
			if (!fresh) {
				section.classList.remove('is-loading');
				fail();
				return;
			}

			var imported = document.importNode(fresh, true);

			imported.classList.add('is-appearing'); // wchodzi przygaszona, zaraz się rozjaśni
			section.replaceWith(imported);

			// dwie klatki, by przeglądarka zdążyła odmalować stan początkowy - inaczej nie ma czego animować
			requestAnimationFrame(function () {
				requestAnimationFrame(function () {
					imported.classList.remove('is-appearing');
				});
			});

			if (push) {
				// pierwsza podmiana: oznaczamy też wpis wyjściowy, by "wstecz" wrócił na stronę 1
				if (!swapped)
					history.replaceState({ asariplugList: true }, '', window.location.href);

				history.pushState({ asariplugList: true }, '', url);
			}
			swapped = true;
			lastUrl = url;

			afterRender(imported, scroll);
		})
		.catch(function (err) {
			window.clearTimeout(timer);
			if (pending === ctrl) pending = null;
			section.classList.remove('is-loading');

			// przerwane, bo ruszyło kolejne żądanie - zostawiamy je w spokoju
			if (!timedOut && err && (err.name === 'AbortError'))
				return;

			fail();
		});
	}

	function onClick(e) {

		if (e.defaultPrevented || (e.button !== 0) || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
			return;

		// dopóki strona się ładuje, zostawiamy klasyczne przejście - żądanie AJAX i tak
		// czekałoby w kolejce za niezakończonymi pobraniami (limit połączeń przeglądarki)
		if (document.readyState !== 'complete')
			return;

		var link = e.target.closest ? e.target.closest(LINK_SELECTOR) : null;
		if (!link || !link.getAttribute('href') || link.classList.contains('active'))
			return;

		var section = link.closest('[id^="cid-"]');
		if (!section || !section.id)
			return; // brak kontenera -> klasyczne przejście

		e.preventDefault();

		// najpierw przewijamy do listy, żeby przygaszona treść i spinner były widoczne
		// już w trakcie wczytywania; po podmianie jesteśmy więc na miejscu
		scrollToSection(section);
		load(section, link.href, true, false);
	}

	// nasłuch delegowany - przetrwa podmianę sekcji
	document.addEventListener('click', onClick, false);

	// Wczytanie treści dla wpisu z historii. Przy niepowodzeniu jedna próba ponowna, a potem
	// zwykłe przeładowanie - treść listy musi zgadzać się z adresem w pasku przeglądarki.
	function historyLoad(url, attempt) {

		var section = sectionForUrl(url);
		if (!section) {
			window.location.reload();
			return;
		}

		lastUrl = url;

		load(section, url, false, false, function () {

			if (attempt < 1)
				window.setTimeout(function () { historyLoad(url, attempt + 1); }, 600);
			else
				window.location.reload();
		});
	}

	// "wstecz"/"dalej" w obrębie stronicowania listy. Wpisy historii zachowują swój stan także
	// po ponownym wczytaniu dokumentu (np. powrót "dalej" z innej strony), więc decyduje stan
	// wpisu, a nie to, czy w tej instancji strony coś już podmienialiśmy.
	window.addEventListener('popstate', function (e) {

		var url = window.location.href;

		if (!swapped && !(e.state && e.state.asariplugList))
			return; // wpis nie pochodzi od nas

		if (url === lastUrl)
			return; // treść już odpowiada adresowi

		historyLoad(url, 0);
	}, false);
})();