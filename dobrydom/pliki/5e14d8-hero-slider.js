/**
 * Hero Slider - auto-advance with dot navigation
 */
(function () {
    'use strict';

    var slidesEl = document.getElementById('hero-slides');
    if (!slidesEl) return;

    var slides = slidesEl.querySelectorAll('.hero-slide');
    if (slides.length < 2) return;

    var dotsEl   = document.getElementById('hero-slider-dots');
    var dots     = dotsEl ? dotsEl.querySelectorAll('.hero-dot') : [];
    var current  = 0;
    var total    = slides.length;
    var interval = null;
    var DELAY    = 5000;

    function goTo(index) {
        slides[current].classList.remove('is-active');
        slides[current].setAttribute('aria-hidden', 'true');
        if (dots[current]) dots[current].classList.remove('is-active');

        current = (index + total) % total;

        slides[current].classList.add('is-active');
        slides[current].setAttribute('aria-hidden', 'false');
        if (dots[current]) dots[current].classList.add('is-active');
    }

    function startAuto() {
        interval = setInterval(function () {
            goTo(current + 1);
        }, DELAY);
    }

    function resetAuto() {
        clearInterval(interval);
        startAuto();
    }

    // Dot clicks
    dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            goTo(parseInt(this.getAttribute('data-index'), 10));
            resetAuto();
        });
    });

    // Touch swipe
    var touchStartX = 0;
    slidesEl.addEventListener('touchstart', function (e) {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    slidesEl.addEventListener('touchend', function (e) {
        var diff = touchStartX - e.changedTouches[0].screenX;
        if (Math.abs(diff) > 50) {
            goTo(diff > 0 ? current + 1 : current - 1);
            resetAuto();
        }
    }, { passive: true });

    startAuto();
})();
