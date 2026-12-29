/**
 * Location autocomplete for property search form.
 * Uses the Asari plugin's own /?asariajax=autoloc endpoint (same as [asariplug-sengine]).
 * Falls back to our WP AJAX handler if autoloc is unavailable.
 * Shows region info (województwo) like the Asari sengine autocomplete.
 */
(function () {
    'use strict';

    var input = document.getElementById('search-locality');
    if (!input) return;

    var asariAutoloc = '/?asariajax=autoloc';
    var fallbackUrl = (typeof ddreAjax !== 'undefined' && ddreAjax.ajaxurl)
        ? ddreAjax.ajaxurl
        : '/wp-admin/admin-ajax.php';

    var wrap = input.parentNode;
    wrap.style.position = 'relative';

    var list = document.createElement('ul');
    list.className = 'location-autocomplete-list';
    list.style.display = 'none';
    wrap.appendChild(list);

    var timer = null;
    var activeIdx = -1;
    var currentItems = [];

    function hideList() {
        list.style.display = 'none';
        list.innerHTML = '';
        activeIdx = -1;
        currentItems = [];
    }

    function renderItems(items) {
        list.innerHTML = '';
        activeIdx = -1;
        currentItems = items || [];
        if (!items || !items.length) { hideList(); return; }

        items.forEach(function (item, idx) {
            var li = document.createElement('li');
            li.className = 'location-autocomplete-item';
            // Rich HTML with region in smaller text (like Asari sengine)
            if (item.region) {
                li.innerHTML = '<span class="loc-ac-region">' + escHtml(item.region) + '</span>' + escHtml(item.label);
            } else {
                li.textContent = item.label;
            }
            li.addEventListener('mousedown', function (e) {
                e.preventDefault();
                input.value = item.label;
                hideList();
            });
            list.appendChild(li);
        });
        list.style.display = 'block';
    }

    function escHtml(s) {
        var d = document.createElement('div');
        d.textContent = s;
        return d.innerHTML;
    }

    function setActive(idx) {
        var els = list.querySelectorAll('.location-autocomplete-item');
        els.forEach(function (el) { el.classList.remove('is-active'); });
        if (idx >= 0 && idx < els.length) {
            els[idx].classList.add('is-active');
            activeIdx = idx;
        }
    }

    function queryAsariAutoloc(q, callback) {
        var body = new URLSearchParams();
        body.append('q', q);

        fetch(asariAutoloc, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: body.toString()
        })
        .then(function (r) { return r.json(); })
        .then(function (data) {
            if (!Array.isArray(data) || !data.length) {
                callback(null);
                return;
            }
            // Each item: { normalizedName: "Podlaskie/Białystok", endName: "Białystok", shortName: "..." }
            var items = data.slice(0, 12).map(function (d) {
                var parts = (d.normalizedName || '').split('/');
                var region = parts.length > 1 ? parts[0] : '';
                return { label: d.endName, value: d.endName, region: region };
            });
            callback(items);
        })
        .catch(function () { callback(null); });
    }

    function queryFallback(q, callback) {
        var url = fallbackUrl + '?action=ddre_location_suggest&q=' + encodeURIComponent(q);
        fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (cities) {
                if (!Array.isArray(cities) || !cities.length) { callback([]); return; }
                callback(cities.map(function (c) { return { label: c, value: c, region: '' }; }));
            })
            .catch(function () { callback([]); });
    }

    function showLoading() {
        list.innerHTML = '<li class="location-autocomplete-loading">wczytywanie...</li>';
        list.style.display = 'block';
    }

    input.addEventListener('input', function () {
        clearTimeout(timer);
        var q = this.value.trim();
        if (q.length < 2) { hideList(); return; }

        showLoading();

        timer = setTimeout(function () {
            queryAsariAutoloc(q, function (items) {
                if (items) {
                    renderItems(items);
                } else {
                    queryFallback(q, renderItems);
                }
            });
        }, 250);
    });

    input.addEventListener('keydown', function (e) {
        var els = list.querySelectorAll('.location-autocomplete-item');
        if (!els.length) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive(Math.min(activeIdx + 1, els.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive(Math.max(activeIdx - 1, 0));
        } else if (e.key === 'Enter' && activeIdx >= 0 && currentItems[activeIdx]) {
            e.preventDefault();
            input.value = currentItems[activeIdx].label;
            hideList();
        } else if (e.key === 'Escape') {
            hideList();
        }
    });

    document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) hideList();
    });
})();
