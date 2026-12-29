/**
 * Radius Search + Offers Cluster Map
 *
 * Part 1 - Radius UI: shows/hides radius dropdown when city is typed or selected,
 *          geocodes the city to lat/lng for server-side radius expansion.
 *          Uses debounced input event (not just blur) for reliable detection.
 * Dependencies: ddreAjax (wp_localize_script)
 */
(function () {
    'use strict';

    var ajaxurl = (typeof ddreAjax !== 'undefined' && ddreAjax.ajaxurl)
        ? ddreAjax.ajaxurl
        : '/wp-admin/admin-ajax.php';

    /* ═══════════════════════════════════════════
     * PART 1: Radius Search UI
     * ═══════════════════════════════════════════ */

    var localityInput = document.getElementById('search-locality');
    var radiusField   = document.getElementById('radius-search-field');
    var radiusSelect  = document.getElementById('search-radius');
    var latInput      = document.getElementById('ddre-lat');
    var lngInput      = document.getElementById('ddre-lng');
    var cityInput     = document.getElementById('ddre-city');

    if (localityInput && radiusField && latInput && lngInput && cityInput) {
        initRadiusUI();
    }

    function initRadiusUI() {
        var lastGeocodedCity = cityInput.value || '';
        var geocodeTimer     = null;
        var isGeocoding      = false;

        function onCityChanged(cityName) {
            if (!cityName || cityName.length < 2) {
                radiusField.style.display = 'none';
                latInput.value  = '';
                lngInput.value  = '';
                cityInput.value = '';
                lastGeocodedCity = '';
                return;
            }

            // Show radius dropdown immediately when city has 2+ chars
            radiusField.style.display = '';

            // Geocode if city changed
            if (cityName !== lastGeocodedCity) {
                lastGeocodedCity = cityName;
                isGeocoding = true;
                geocodeCity(cityName, function (result) {
                    isGeocoding = false;
                    if (result) {
                        latInput.value  = result.lat;
                        lngInput.value  = result.lng;
                        cityInput.value = cityName;
                    }
                });
            }
        }

        // ── Strategy 1: Debounced input event (primary, catches all typing) ──
        localityInput.addEventListener('input', function () {
            var val = this.value.trim();

            if (val === '') {
                clearTimeout(geocodeTimer);
                radiusField.style.display = 'none';
                latInput.value  = '';
                lngInput.value  = '';
                cityInput.value = '';
                lastGeocodedCity = '';
                return;
            }

            // Debounce geocoding while user types (500ms)
            clearTimeout(geocodeTimer);
            if (val.length >= 2) {
                geocodeTimer = setTimeout(function () {
                    onCityChanged(val);
                }, 500);
            }
        });

        // ── Strategy 2: Immediate on autocomplete item click ──
        // The autocomplete (search-autocomplete.js) creates .location-autocomplete-list
        // and adds items with mousedown handlers that set input.value.
        // We use MutationObserver to detect new items AND a polling check.

        // Observe autocomplete list for new items
        function observeAutocomplete() {
            var acList = localityInput.parentNode.querySelector('.location-autocomplete-list');
            if (!acList) {
                // List not created yet - retry in 200ms (autocomplete.js may load later)
                setTimeout(observeAutocomplete, 200);
                return;
            }

            var observer = new MutationObserver(function (mutations) {
                mutations.forEach(function (m) {
                    for (var i = 0; i < m.addedNodes.length; i++) {
                        var node = m.addedNodes[i];
                        if (node.nodeType === 1 && node.classList.contains('location-autocomplete-item')) {
                            attachItemListener(node);
                        }
                    }
                });
            });
            observer.observe(acList, { childList: true });
        }
        observeAutocomplete();

        function attachItemListener(li) {
            li.addEventListener('mousedown', function () {
                // The autocomplete sets input.value synchronously in its own mousedown.
                // We read the value after a short delay.
                clearTimeout(geocodeTimer);
                setTimeout(function () {
                    var val = localityInput.value.trim();
                    if (val) onCityChanged(val);
                }, 80);
            });
        }

        // ── Strategy 3: Enter key (selects autocomplete item) ──
        localityInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                clearTimeout(geocodeTimer);
                setTimeout(function () {
                    var val = localityInput.value.trim();
                    if (val) onCityChanged(val);
                }, 80);
            }
        });

        // ── Strategy 4: Form submit guard ──
        // If user typed a city but geocoding hasn't finished, wait briefly.
        var form = localityInput.closest('form');
        if (form) {
            form.addEventListener('submit', function (e) {
                var val = localityInput.value.trim();
                var radiusVal = radiusSelect ? parseInt(radiusSelect.value, 10) : 0;

                // If city is typed and radius > 0 but we have no coordinates yet,
                // trigger geocoding and delay submit briefly
                if (val && radiusVal > 0 && (!latInput.value || !lngInput.value || val !== cityInput.value)) {
                    e.preventDefault();
                    onCityChanged(val);
                    // Wait for geocoding to complete (max 2s)
                    var attempts = 0;
                    var waitForGeocode = setInterval(function () {
                        attempts++;
                        if (!isGeocoding || attempts > 20) {
                            clearInterval(waitForGeocode);
                            form.submit();
                        }
                    }, 100);
                }
            });
        }

        // ── Strategy 5: If page loaded with existing params ──
        if (latInput.value && lngInput.value) {
            radiusField.style.display = '';
        }
    }

    function geocodeCity(city, callback) {
        fetch(ajaxurl + '?action=ddre_geocode_city&city=' + encodeURIComponent(city))
            .then(function (r) { return r.json(); })
            .then(function (data) {
                callback(data.success ? data.data : null);
            })
            .catch(function () { callback(null); });
    }

    /* ═══════════════════════════════════════════
     * PART 2: Map Popup Photo Fix
     *
     * Asari's sengine_osmap.js loads map popups without property photos
     * (initial render uses empty src, AJAX mapoffer fills it later).
     * When the AJAX image fails or returns an icon, we retry loading
     * the real photo via the Asari image endpoint.
     * ═══════════════════════════════════════════ */

    function initMapPopupFix() {
        // Watch for Leaflet popups opening
        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (m) {
                for (var i = 0; i < m.addedNodes.length; i++) {
                    var node = m.addedNodes[i];
                    if (node.nodeType !== 1) continue;
                    // Leaflet popup pane or popup content
                    var popup = node.classList && node.classList.contains('leaflet-popup')
                        ? node
                        : node.querySelector && node.querySelector('.leaflet-popup');
                    if (popup) fixPopupImage(popup);
                }
            });
        });

        // Observe the map container for popup changes
        var mapEl = document.getElementById('asariplug_sengine_map') ||
                    document.querySelector('.asariplug_sengine_map');
        if (!mapEl) return;

        observer.observe(mapEl, { childList: true, subtree: true });
    }

    function fixPopupImage(popup) {
        // Wait a short moment for Asari's own AJAX to fire first
        setTimeout(function () {
            var img = popup.querySelector('.infobox-image img');
            if (!img) return;

            var src = img.getAttribute('src') || '';
            var isBroken = !src || src.indexOf('mapico/') !== -1 || src === window.location.href;

            if (!isBroken) return; // Real photo already loaded

            // Get offer ID from infobox-inner data attribute
            var inner = popup.querySelector('.infobox-inner');
            if (!inner || !inner.dataset.id) return;

            var offerId = inner.dataset.id;

            // Fetch offer data from Asari's mapoffer endpoint
            fetch('/?asariajax=mapoffer&id_asari=' + offerId)
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    if (data && data[6] && data[6].indexOf('mapico/') === -1) {
                        img.setAttribute('src', data[6]);
                    }
                })
                .catch(function () { /* keep existing icon as fallback */ });
        }, 500);
    }

    // Init when DOM is ready (map might load later)
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            setTimeout(initMapPopupFix, 1000);
        });
    } else {
        setTimeout(initMapPopupFix, 1000);
    }

})();
