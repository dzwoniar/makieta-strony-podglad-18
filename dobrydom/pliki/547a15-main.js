/**
 * Dobry Dom Real Estate Theme - Main JS
 */

(function () {
    'use strict';

    // ── Mobile Menu ──
    var menuToggle = document.getElementById('mobile-menu-toggle');
    var mobileMenu = document.getElementById('mobile-menu');
    var siteHeader = document.getElementById('site-header');

    function openMobileMenu() {
        mobileMenu.classList.add('active');
        if (siteHeader) siteHeader.classList.add('menu-open');
        menuToggle.setAttribute('aria-expanded', 'true');
        mobileMenu.setAttribute('aria-hidden', 'false');
    }

    function closeMobileMenu() {
        mobileMenu.classList.remove('active');
        if (siteHeader) siteHeader.classList.remove('menu-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
    }

    if (menuToggle && mobileMenu) {
        menuToggle.addEventListener('click', function () {
            if (mobileMenu.classList.contains('active')) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });

        // Close on link click
        mobileMenu.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', closeMobileMenu);
        });

        // Close on Escape key
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && mobileMenu.classList.contains('active')) {
                closeMobileMenu();
            }
        });

        // Close when clicking outside the header
        document.addEventListener('click', function (e) {
            if (mobileMenu.classList.contains('active') && !siteHeader.contains(e.target)) {
                closeMobileMenu();
            }
        });
    }

    // ── Header Scroll Effect ──
    if (siteHeader) {
        window.addEventListener('scroll', function () {
            if (window.pageYOffset > 20) {
                siteHeader.classList.add('scrolled');
            } else {
                siteHeader.classList.remove('scrolled');
            }
        }, { passive: true });
    }

    // ── Advanced Search Toggle ──
    const toggleBtn = document.getElementById('toggle-advanced');
    const advancedFilters = document.getElementById('advanced-filters');

    if (toggleBtn && advancedFilters) {
        // Show if any advanced fields have values
        const hasValues = advancedFilters.querySelectorAll('input');
        let shouldShow = false;
        hasValues.forEach(function (input) {
            if (input.value) shouldShow = true;
        });

        if (shouldShow) {
            advancedFilters.style.display = 'flex';
            toggleBtn.classList.add('active');
        }

        toggleBtn.addEventListener('click', function () {
            const isVisible = advancedFilters.style.display !== 'none';
            advancedFilters.style.display = isVisible ? 'none' : 'flex';
            toggleBtn.classList.toggle('active');
        });
    }

    // ── Property Tabs (Homepage) ──
    const tabBtns = document.querySelectorAll('.tab-btn');
    const propertyCards = document.querySelectorAll('#featured-properties .property-card');

    tabBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            tabBtns.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');

            const type = btn.getAttribute('data-type');
            propertyCards.forEach(function (card) {
                if (type === 'all') {
                    card.style.display = '';
                } else {
                    const cardType = card.querySelector('.badge--type');
                    if (cardType && cardType.textContent.toLowerCase().includes(type)) {
                        card.style.display = '';
                    } else {
                        card.style.display = 'none';
                    }
                }
            });
        });
    });

    // ── Smooth scroll for anchor links ──
    // Odnośnik do sekcji z formularzem przewija od razu do formularza (na telefonie formularz
    // stoi pod tekstem sekcji, więc inaczej trzeba go szukać).
    window.ddreFormTarget = function (target) {
        if (!target || target.tagName === 'FORM') return target;
        const form = target.querySelector('form:not([hidden]):not(.inw-form--quick)');
        if (!form) return target;
        return form.closest('[class*="__form"], [class*="form-card"], [class*="form-wrap"], [class*="formularz__box"]') || form;
    };
    window.ddreScrollTo = function (el) {
        const hdr = document.getElementById('site-header');
        let off = 16;
        if (hdr && getComputedStyle(hdr).position.match(/fixed|sticky/)) off += hdr.getBoundingClientRect().height;
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - off, behavior: reduce ? 'auto' : 'smooth' });
    };
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            if (this.hasAttribute('data-inw-ask')) return; // obsługuje inwestycja.js
            const href = this.getAttribute('href');
            if (href.length < 2) return;
            let target = null;
            try { target = document.querySelector(href); } catch (err) { return; }
            if (target) {
                e.preventDefault();
                window.ddreScrollTo(window.ddreFormTarget(target));
            }
        });
    });

    // ── Scroll Animations ──
    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08 });

        // Observe all animatable elements
        document.querySelectorAll([
            '.animate-on-scroll',
            '.animate-slide-left',
            '.animate-slide-right',
            '.animate-scale',
            '.fade-in',
            '.property-card',
            '.value-card',
            '.category-card',
            '.location-card',
            '.post-card',
            '.blog-card',
            '.process-step',
            '.service-card',
            '.testimonial-card',
            '.sell-benefit',
            '.team-member',
            '.office-card',
            '.international-card',
            '.widget-offers .property',
            '.widget-team .person'
        ].join(',')).forEach(function (el) {
            // Add the animate class so CSS can handle the initial state
            if (!el.classList.contains('animate-on-scroll') &&
                !el.classList.contains('animate-slide-left') &&
                !el.classList.contains('animate-slide-right') &&
                !el.classList.contains('animate-scale') &&
                !el.classList.contains('fade-in')) {
                el.classList.add('animate-on-scroll');
            }
            observer.observe(el);
        });

        // Stagger-children: auto-animate direct children
        document.querySelectorAll('.stagger-children').forEach(function (container) {
            Array.prototype.forEach.call(container.children, function (child) {
                if (!child.classList.contains('animate-on-scroll') &&
                    !child.classList.contains('visible')) {
                    child.classList.add('animate-on-scroll');
                    observer.observe(child);
                }
            });
        });

        // Title typing - word-aware character reveal (preserves line wrapping)
        var charDelay = 0.03; // 30ms per character
        document.querySelectorAll('.section-title, .page-hero h1, .blog-title, .page-title, .valuation-form-header h2').forEach(function (el) {
            if (el.classList.contains('visible')) return;
            var text = el.textContent;
            el.textContent = '';
            var words = text.split(' ');
            var charIndex = 0;
            for (var w = 0; w < words.length; w++) {
                if (w > 0) {
                    // Regular space as text node - allows line break here
                    el.appendChild(document.createTextNode(' '));
                    charIndex++;
                }
                var wordSpan = document.createElement('span');
                wordSpan.style.whiteSpace = 'nowrap';
                wordSpan.style.display = 'inline';
                for (var c = 0; c < words[w].length; c++) {
                    var span = document.createElement('span');
                    span.className = 'char';
                    span.textContent = words[w][c];
                    span.style.transitionDelay = (charIndex * charDelay) + 's';
                    wordSpan.appendChild(span);
                    charIndex++;
                }
                el.appendChild(wordSpan);
            }
            el.style.setProperty('--underline-delay', (charIndex * charDelay + 0.1) + 's');
            el.classList.add('title-typing');
            observer.observe(el);
        });

        // Section label reveal - subtle fade-up before title
        document.querySelectorAll('.section-header .section-label, .page-hero .section-label').forEach(function (el) {
            if (!el.classList.contains('visible')) {
                el.classList.add('label-reveal');
                observer.observe(el);
            }
        });

        // Page hero description - fade-up with delay
        document.querySelectorAll('.page-hero p').forEach(function (el) {
            if (!el.classList.contains('visible') && !el.classList.contains('animate-on-scroll')) {
                el.classList.add('animate-on-scroll');
                el.style.transitionDelay = '.3s';
                observer.observe(el);
            }
        });

        // Stats counter animation
        var statsObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    var el = entry.target;
                    var target = parseInt(el.textContent.replace(/\D/g, ''), 10);
                    if (isNaN(target) || target === 0) return;
                    var suffix = el.textContent.replace(/[\d\s]/g, '');
                    var duration = 1500;
                    var start = 0;
                    var startTime = null;
                    function step(timestamp) {
                        if (!startTime) startTime = timestamp;
                        var progress = Math.min((timestamp - startTime) / duration, 1);
                        var eased = 1 - Math.pow(1 - progress, 3);
                        el.textContent = Math.floor(eased * target) + suffix;
                        if (progress < 1) requestAnimationFrame(step);
                    }
                    requestAnimationFrame(step);
                    statsObserver.unobserve(el);
                }
            });
        }, { threshold: 0.5 });

        document.querySelectorAll('.stat-number').forEach(function (el) {
            statsObserver.observe(el);
        });
    }

    // ── Location Autocomplete ──
    var localityInput = document.getElementById('search-locality');
    if (localityInput && typeof ddreAjax !== 'undefined') {
        var acWrap = null;
        var acList = null;
        var acTimer = null;
        var acIndex = -1;

        // Wrap the input for positioning
        acWrap = document.createElement('div');
        acWrap.className = 'ac-wrap';
        localityInput.parentNode.insertBefore(acWrap, localityInput);
        acWrap.appendChild(localityInput);

        acList = document.createElement('ul');
        acList.className = 'ac-list';
        acWrap.appendChild(acList);

        function acHide() {
            acList.innerHTML = '';
            acList.style.display = 'none';
            acIndex = -1;
        }

        function acHighlight(idx) {
            var items = acList.querySelectorAll('li');
            items.forEach(function (li, i) { li.classList.toggle('ac-active', i === idx); });
            acIndex = idx;
        }

        localityInput.addEventListener('input', function () {
            var val = this.value.trim();
            clearTimeout(acTimer);
            if (val.length < 2) { acHide(); return; }

            acTimer = setTimeout(function () {
                var xhr = new XMLHttpRequest();
                xhr.open('GET', ddreAjax.ajaxurl + '?action=ddre_location_autocomplete&term=' + encodeURIComponent(val));
                xhr.onload = function () {
                    if (xhr.status !== 200) return;
                    var data = JSON.parse(xhr.responseText);
                    if (!data || !data.length) { acHide(); return; }

                    acList.innerHTML = '';
                    data.forEach(function (item, i) {
                        var li = document.createElement('li');
                        // Bold the matching part
                        var regex = new RegExp('(' + val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
                        li.innerHTML = item.label.replace(regex, '<strong>$1</strong>');
                        li.setAttribute('data-value', item.value);
                        li.addEventListener('mousedown', function (e) {
                            e.preventDefault();
                            localityInput.value = this.getAttribute('data-value');
                            acHide();
                        });
                        acList.appendChild(li);
                    });
                    acList.style.display = 'block';
                    acIndex = -1;
                };
                xhr.send();
            }, 250);
        });

        localityInput.addEventListener('keydown', function (e) {
            var items = acList.querySelectorAll('li');
            if (!items.length) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                acHighlight(acIndex < items.length - 1 ? acIndex + 1 : 0);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                acHighlight(acIndex > 0 ? acIndex - 1 : items.length - 1);
            } else if (e.key === 'Enter' && acIndex >= 0) {
                e.preventDefault();
                localityInput.value = items[acIndex].getAttribute('data-value');
                acHide();
            } else if (e.key === 'Escape') {
                acHide();
            }
        });

        localityInput.addEventListener('blur', function () {
            setTimeout(acHide, 200);
        });
    }

    // ── Offers Search Engine Filter Toggle (inside map info bar) ──
    var mapInfoBar = document.querySelector('.asariplug_sengine_mapsearch_info');
    var searchEngine = document.querySelector('.offers-search-engine');

    if (mapInfoBar && searchEngine) {
        // Create "Szukaj" button in map bar → submits the search form
        var searchBtn = document.createElement('div');
        searchBtn.className = 'asariplug_sengine_mapsearch_searchBtn';
        searchBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg> Szukaj';
        mapInfoBar.appendChild(searchBtn);

        searchBtn.addEventListener('click', function () {
            var sengineForm = searchEngine.querySelector('form') ||
                              document.querySelector('.asariplug_sengine form');
            if (sengineForm) {
                sengineForm.submit();
            }
        });

        // Auto-submit form when map area selection changes (mapa input set to 1)
        var mapaInput = document.querySelector('.asariplug_sengine input[name="mapa"]');
        if (mapaInput) {
            var lastMapaValue = mapaInput.value;
            // Watch for Asari plugin setting mapa=1 after area selection
            var mapaObserver = new MutationObserver(function() {
                if (mapaInput.value === '1' && lastMapaValue !== '1') {
                    lastMapaValue = '1';
                    // Small delay to let plugin finish setting all bounds
                    setTimeout(function() {
                        var sengineForm = searchEngine.querySelector('form') ||
                                          document.querySelector('.asariplug_sengine form');
                        if (sengineForm) {
                            sengineForm.submit();
                        }
                    }, 500);
                }
            });
            mapaObserver.observe(mapaInput, { attributes: true, attributeFilter: ['value'] });

            // Also watch via setInterval (MutationObserver may not catch .value changes)
            setInterval(function() {
                if (mapaInput.value === '1' && lastMapaValue !== '1') {
                    lastMapaValue = '1';
                    setTimeout(function() {
                        var sengineForm = searchEngine.querySelector('form') ||
                                          document.querySelector('.asariplug_sengine form');
                        if (sengineForm) {
                            sengineForm.submit();
                        }
                    }, 500);
                }
                lastMapaValue = mapaInput.value;
            }, 1000);
        }
    }

    // ── Map icon click → scroll to map so user sees it activated ──
    var mapTrigger = document.querySelector('.f_location_locality_mapTrigger');
    var mapWidget = document.querySelector('.asariplug_sengine_mapsearch');
    if (mapTrigger && mapWidget) {
        mapTrigger.addEventListener('click', function () {
            setTimeout(function () {
                mapWidget.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 300);
        });
    }

    // ── Inject Radius Search into Asari sengine form ──
    (function initSengineRadius() {
        var sengineLocInput = document.querySelector('.asariplug_sengine_locAuto_input');
        if (!sengineLocInput) return;

        var sengineForm = sengineLocInput.closest('form');
        if (!sengineForm) return;

        // Don't inject if hero form (already has its own radius)
        if (sengineForm.closest('.hero-sengine-wrap, .property-search')) return;

        // Find the location field's parent row/column
        var locWrap = sengineLocInput.closest('.asariplug_sengine_colSpan_1') ||
                      sengineLocInput.closest('.asariplug_sengine_hideSection') ||
                      sengineLocInput.parentNode.parentNode;

        // Build radius dropdown
        var radiusDiv = document.createElement('div');
        radiusDiv.className = 'asariplug_sengine_colSpan_1 ddre-sengine-radius';
        radiusDiv.innerHTML =
            '<label style="display:block;font-size:.75rem;font-weight:600;color:var(--color-text-muted,#888);text-transform:uppercase;letter-spacing:.08em;margin-bottom:.5rem;">Promień</label>' +
            '<select name="ddre_radius" class="ddre-sengine-radius-select" style="width:100%;padding:.75rem 1rem;border:1px solid #ddd;border-radius:8px;font-size:.95rem;background:#fafafa;height:48px;box-sizing:border-box;">' +
            '<option value="0">+ 0 km</option>' +
            '<option value="5">+ 5 km</option>' +
            '<option value="10">+ 10 km</option>' +
            '<option value="15">+ 15 km</option>' +
            '<option value="25">+ 25 km</option>' +
            '<option value="50">+ 50 km</option>' +
            '<option value="75">+ 75 km</option>' +
            '</select>' +
            '<input type="hidden" name="ddre_lat" class="ddre-sengine-lat" value="">' +
            '<input type="hidden" name="ddre_lng" class="ddre-sengine-lng" value="">' +
            '<input type="hidden" name="ddre_city" class="ddre-sengine-city" value="">';

        // Insert after location column
        if (locWrap && locWrap.parentNode) {
            locWrap.parentNode.insertBefore(radiusDiv, locWrap.nextSibling);
        }

        // Geocode when Asari selects a location
        var latField = radiusDiv.querySelector('.ddre-sengine-lat');
        var lngField = radiusDiv.querySelector('.ddre-sengine-lng');
        var cityField = radiusDiv.querySelector('.ddre-sengine-city');
        var lastCity = '';
        var ajaxurl = (typeof ddreAjax !== 'undefined') ? ddreAjax.ajaxurl : '/wp-admin/admin-ajax.php';

        function geocodeForRadius() {
            // Read from Asari's hidden inputs (f_location_locality[])
            var hiddenLocs = sengineForm.querySelectorAll('input[name="f_location_locality[]"]');
            var city = '';
            if (hiddenLocs.length > 0) {
                var val = hiddenLocs[hiddenLocs.length - 1].value;
                // Extract city name from path (e.g. "Podlaskie/Białystok" → "Białystok")
                city = val.indexOf('/') !== -1 ? val.split('/').pop() : val;
            }
            if (!city) {
                city = sengineLocInput.value.trim();
            }
            if (!city || city === lastCity) return;
            lastCity = city;
            cityField.value = city;

            fetch(ajaxurl + '?action=ddre_geocode_city&city=' + encodeURIComponent(city))
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    if (data.success) {
                        latField.value = data.data.lat;
                        lngField.value = data.data.lng;
                    }
                })
                .catch(function () {});
        }

        // Watch for Asari adding hidden f_location_locality[] inputs
        var selContainer = sengineForm.querySelector('.asariplug_sengine_locaAuto_selected');
        if (selContainer) {
            new MutationObserver(function () {
                setTimeout(geocodeForRadius, 100);
            }).observe(selContainer, { childList: true, subtree: true });
        }

        // Also watch direct input
        sengineLocInput.addEventListener('change', function () {
            setTimeout(geocodeForRadius, 300);
        });

        // Pre-fill from URL if arriving with radius params
        var urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('ddre_radius')) {
            var sel = radiusDiv.querySelector('select');
            sel.value = urlParams.get('ddre_radius');
            latField.value = urlParams.get('ddre_lat') || '';
            lngField.value = urlParams.get('ddre_lng') || '';
            cityField.value = urlParams.get('ddre_city') || '';
        }
    })();

    // ── Map override: redirect maploc AJAX to our theme endpoint ──
    (function initMapOverride() {
        var ajaxurl = (typeof ddreAjax !== 'undefined') ? ddreAjax.ajaxurl : '/wp-admin/admin-ajax.php';

        // Intercept maploc AJAX → redirect to our endpoint + cache image URLs
        var markerImages = {};
        var maplocStartTime = 0;
        if (typeof jQuery !== 'undefined') {
            jQuery.ajaxPrefilter(function(options) {
                if (options.url && options.url.indexOf('asariajax=maploc') !== -1) {
                    var params = options.url.split('?')[1] || '';
                    params = params.replace(/asariajax=maploc&?/, '').replace(/^&/, '');
                    options.url = ajaxurl + '?action=ddre_maploc&' + params;
                    maplocStartTime = performance.now();
                }
            });
            // Cache image URLs from maploc response + debug timing
            jQuery(document).ajaxComplete(function(event, xhr, settings) {
                if (settings.url && settings.url.indexOf('action=ddre_maploc') !== -1) {
                    try {
                        var data = JSON.parse(xhr.responseText);
                        if (Array.isArray(data)) {
                            var photos = 0, icons = 0;
                            data.forEach(function(m) {
                                if (m[14] && m[6] && m[6].indexOf('mapico/') === -1) {
                                    markerImages[m[14]] = m[6];
                                    photos++;
                                } else { icons++; }
                            });
                        } else {
                            }
                    } catch(e) {
                    }
                    maplocStartTime = 0;
                }

                // Also debug any maploc errors
                if (settings.url && settings.url.indexOf('action=ddre_maploc') !== -1 && xhr.status !== 200) {
                }
            });

            // Debug: log if original plugin maploc is called (should be intercepted)
            jQuery(document).ajaxComplete(function(event, xhr, settings) {
                if (settings.url && settings.url.indexOf('asariajax=maploc') !== -1) {
                }
            });
        }

        // When popup opens → set photo instantly from cached markerImages (no AJAX needed)
        document.addEventListener('click', function(e) {
            setTimeout(function() {
                var popup = document.querySelector('.leaflet-popup-content .infobox-inner');
                if (!popup) return;
                var img = popup.querySelector('.infobox-image img');
                if (!img || img.getAttribute('data-loaded') === '1') return;

                var idAsari = popup.getAttribute('data-id');
                if (!idAsari) return;

                // Instant: use cached URL from maploc response
                if (markerImages[idAsari]) {
                    img.src = markerImages[idAsari];
                    img.style.objectFit = 'cover';
                    img.style.padding = '0';
                    img.style.background = 'none';
                    img.setAttribute('data-loaded', '1');
                } else {
                    // Fallback: AJAX
                    fetch(ajaxurl + '?action=ddre_map_image&id=' + idAsari)
                        .then(function(r) { return r.json(); })
                        .then(function(data) {
                            if (data.success && data.data && data.data.url && data.data.url.indexOf('mapico/') === -1) {
                                img.src = data.data.url;
                                img.style.objectFit = 'cover';
                                img.style.padding = '0';
                                img.style.background = 'none';
                                img.setAttribute('data-loaded', '1');
                            }
                        }).catch(function() {});
                }
            }, 50);
        });

        // Style icon placeholders
        var mapEl = document.querySelector('.asariplug_sengine_mapsearch');
        if (mapEl) {
            new MutationObserver(function(muts) {
                muts.forEach(function(m) {
                    m.addedNodes.forEach(function(n) {
                        if (n.nodeType !== 1) return;
                        (n.querySelectorAll ? n.querySelectorAll('.infobox-image img') : []).forEach(function(img) {
                            if (img.src && (img.src.indexOf('mapico/') !== -1 || img.src.indexOf('ovgfx/') !== -1)) {
                                img.style.objectFit = 'contain';
                                img.style.padding = '25px';
                                img.style.background = '#f5f5f5';
                            }
                        });
                    });
                });
            }).observe(mapEl, { childList: true, subtree: true });
        }

    })();

    // ── Fix broken offer images in list (plugin renders broken URLs) ──
    (function fixOfferImages() {
        var ajaxurl = (typeof ddreAjax !== 'undefined') ? ddreAjax.ajaxurl : '/wp-admin/admin-ajax.php';

        function fixBrokenImages() {
            var cards = document.querySelectorAll('.widget-offers .property .image img, .asari-offers-wrapper img');
            cards.forEach(function(img, idx) {
                if (img.getAttribute('data-fixed')) return;

                var src = img.src || img.getAttribute('src') || '';
                var attrSrc = img.getAttribute('src') || '';
                var isBroken = !img.complete || img.naturalWidth === 0;
                var isSuspicious = !src || src.indexOf('asariApiImg') !== -1 || src === window.location.href;


                // Detect Asari "no image" placeholder (loads OK but is gray ⛔ icon)
                if (!isBroken && img.complete && img.naturalWidth > 0 && !img.getAttribute('data-checked')) {
                    img.setAttribute('data-checked', '1');
                    try {
                        var canvas = document.createElement('canvas');
                        canvas.width = 8; canvas.height = 8;
                        var ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, 8, 8);
                        var px = ctx.getImageData(0, 0, 8, 8).data;
                        var grayCount = 0;
                        for (var p = 0; p < px.length; p += 4) {
                            if (Math.abs(px[p] - px[p+1]) < 15 && Math.abs(px[p+1] - px[p+2]) < 15 && px[p] > 160) grayCount++;
                        }
                        if (grayCount > 50) {
                            // It's a placeholder - try loading real image via our endpoint
                            isBroken = true;
                            isSuspicious = true;
                        }
                    } catch(e) {}
                }

                if (isBroken || isSuspicious) {
                    var link = img.closest('a[href*="lid="]') || img.closest('.offer-box a') || img.closest('a');
                    if (!link) return;

                    var href = link.getAttribute('href') || '';
                    var lidMatch = href.match(/[,\/](\d+)(?:\/|$)/) || href.match(/lid=(\d+)/);
                    if (!lidMatch) return;

                    var offerId = lidMatch[1];
                    img.setAttribute('data-fixed', 'loading');
                    img.style.opacity = '0.3';

                    fetch(ajaxurl + '?action=ddre_map_image&id=' + offerId + '&size=offer-list')
                        .then(function(r) { return r.json(); })
                        .then(function(data) {
                            if (data.success && data.data && data.data.url && data.data.url.indexOf('mapico/') === -1) {
                                img.src = data.data.url;
                                img.style.opacity = '1';
                                img.setAttribute('data-fixed', '1');
                            } else {
                                img.style.opacity = '1';
                                img.setAttribute('data-fixed', 'failed');
                            }
                        })
                        .catch(function() {
                            img.style.opacity = '1';
                            img.setAttribute('data-fixed', 'error');
                        });
                }
            });
        }

        // Run after page load + after AJAX content updates
        if (document.readyState === 'complete') {
            setTimeout(fixBrokenImages, 500);
        } else {
            window.addEventListener('load', function() { setTimeout(fixBrokenImages, 500); });
        }

        // Watch for dynamically loaded offers (AJAX pagination)
        if (typeof jQuery !== 'undefined') {
            jQuery(document).ajaxComplete(function() {
                setTimeout(fixBrokenImages, 300);
            });
        }
    })();

    // ── Offer card image slider (swipe + arrows, no Owl Carousel needed) ──
    (function initOfferSliders() {
        function setupSliders() {
            var sliders = document.querySelectorAll('.widget-offers .image._slider');
            if (!sliders.length) return;

            sliders.forEach(function(slider) {
                if (slider.getAttribute('data-slider-init')) return;
                slider.setAttribute('data-slider-init', '1');

                var imgs = slider.querySelectorAll('img');
                if (imgs.length < 2) return;

                var current = 0;
                var total = imgs.length;

                imgs.forEach(function(img, i) {
                    img.style.position = i === 0 ? 'relative' : 'absolute';
                    img.style.top = '0';
                    img.style.left = '0';
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.opacity = i === 0 ? '1' : '0';
                    img.style.transition = 'opacity .25s';
                    if (i > 0) img.style.pointerEvents = 'none';
                });

                function goTo(idx) {
                    if (idx < 0) idx = total - 1;
                    if (idx >= total) idx = 0;
                    imgs[current].style.opacity = '0';
                    imgs[current].style.position = 'absolute';
                    current = idx;
                    imgs[current].style.opacity = '1';
                    imgs[current].style.position = 'relative';
                    if (counter) counter.textContent = (current + 1) + '/' + total;
                }

                // Arrows
                var prevBtn = document.createElement('button');
                prevBtn.className = 'dd-slider-arrow dd-slider-prev';
                prevBtn.innerHTML = '&#8249;';
                prevBtn.addEventListener('click', function(e) { e.preventDefault(); e.stopPropagation(); goTo(current - 1); });

                var nextBtn = document.createElement('button');
                nextBtn.className = 'dd-slider-arrow dd-slider-next';
                nextBtn.innerHTML = '&#8250;';
                nextBtn.addEventListener('click', function(e) { e.preventDefault(); e.stopPropagation(); goTo(current + 1); });

                var counter = document.createElement('span');
                counter.className = 'dd-slider-counter';
                counter.textContent = '1/' + total;

                slider.appendChild(prevBtn);
                slider.appendChild(nextBtn);
                slider.appendChild(counter);

                // Touch swipe
                var touchStartX = 0;
                slider.addEventListener('touchstart', function(e) { touchStartX = e.changedTouches[0].screenX; }, {passive: true});
                slider.addEventListener('touchend', function(e) {
                    var diff = touchStartX - e.changedTouches[0].screenX;
                    if (Math.abs(diff) > 40) {
                        e.preventDefault();
                        if (diff > 0) goTo(current + 1);
                        else goTo(current - 1);
                    }
                });
            });
        }

        // Init on load + after AJAX pagination
        setTimeout(setupSliders, 500);
        if (typeof jQuery !== 'undefined') {
            jQuery(document).ajaxComplete(function() { setTimeout(setupSliders, 300); });
        }
    })();

})();
