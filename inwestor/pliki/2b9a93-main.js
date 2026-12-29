(function ($) {
    'use strict';

    const buttonMore_activationMargin = 80;

    var $document = $(document),
        $window = $(window),
        $body = $('body:first'),
        $header,
        $main,
        $sliders,
        $templateSlider,
        $moreButton,
        $bookmarkButtons,
        debug = $body.hasClass('debug');

    // =========================================================================================================
    // DOCUMENT-READY
    // =========================================================================================================

    $document.ready(function ($) {

        var //$body = $('body:first'),
            $header = $('#header'),
            $main = $('#main'),
            $lightGallery = $('.light-gallery'),
            $buttonLightGallery = $('.button-light-gallery'),
            // $slider = $('#slider'),
            menuClicked = 0;

        debug = $body.hasClass('debug');


        // --------------------------------
        // Top-Bar Contact Links

        var $contactLinks = $('#top-bar .widget-contact > li > a');

        $.each($contactLinks, function (i, v) {
            var linkInner = $(v).text();

            /*if (debug)
                console.log('$contactLink "child"/text = ' + linkInner + "\n");*/

            $(v).empty().append('<span>' + linkInner + '</span><span></span>');
        });


        // --------------------------------
        // Sliders init

        $sliders = $('.wp-block-group.slider,._slider');

        if (isThere($sliders))
            sliders_init($sliders);


        // --------------------------------
        // lightGallery init

        if (isThere($lightGallery))
            lightGallery_init($lightGallery);

        if (isThere($buttonLightGallery))
            lightGalleryListener_init($buttonLightGallery);


        // --------------------------------
        // Header - Sliding part

        //$window.load(headerSliding_init());


        // --------------------------------
        // Header - Mobile part

        //$window.load(headerMobile_init());


        // --------------------------------
        // Mobile Menu - toggle button operation

        var $navToggle = $('#mobile-menu-toggle');

        if (isThere($navToggle))
            navToggleInteraction($navToggle);


        // -------------------------------
        // Mobile Menu - interaction handler

        var $navMenuMobile = $('#navigation-mobile-container > .navigation > .menu');

        if (isThere($navMenuMobile))
            navMenuInteraction($navMenuMobile);


        // ----------------------------------------------------------------------
        // "There's More" button

        let $slider = $('#slider'),
            $theresMoreButton = $slider.children('.theres-more-button');

        if (isThere($theresMoreButton))
            $theresMoreButton.on('click', (evt) => {
                evt.preventDefault();
                $window.scrollTop($slider.next().offset().top);
            });


        // ----------------------------------------------------------------------
        // "Scroll to <element-ID>"

        let $links = $body.find('button.btn[data-scroll-to], a[data-scroll-to], a[href^=\'#\']');

        if (isThere($links)) {

            $links.on('click', (evt) => {
                evt.preventDefault();
                let $el = $(evt.target),
                    target = $el.data('scroll-to');

                if (isThere(target)) {
                    let $target = $('#' + target);
                    $window.scrollTop($target.offset().top);
                }
            });
        }


        // ----------------------------------------------------------------------
        // Selectpicker (Bootstrap)

        if (typeof $().selectpicker() == 'object') {
            var $select = $('select:not(.selectpicker)').not('.asariplug_common_box > select');
            if (isThere($select))
                selectpicker_init($select);
        }


        // ----------------------------------------------------------------------
        // Datepicker (jQuery UI)

        //if (typeof $document.datepicker === 'function')
        $('.form-group.meeting > .form-control.datepicker').datepicker({
            dateFormat: 'yy-mm-dd'
        });


        // ----------------------------------------------------------------------
        // Timepicker (jQuery)

        //if (typeof $document.timepicker === 'function')
        $('.form-group.meeting > .form-control.timepicker').timepicker({
            timeFormat: 'H:mm',
            interval: 15,
            minTime: '00:00',
            maxTime: '23:59',
            defaultTime: $(this).val(),
            dynamic: true,
            dropdown: true,
            scrollbar: true
        });


        // ----------------------------------------------------------------------
        // Bookmark buttons

        $bookmarkButtons = $('.bookmark');

        if (isThere($bookmarkButtons))
            bookmarkButtons_init($bookmarkButtons);


        // ----------------------------------------------------------------------
        // Linking support

        // Property Categories
        let $categories = $('.the-content .wp-block-group[class*=\'categories-\']');

        if (isThere($categories))
            linkSupport_categories($categories);


        // ----------------------------------------------------------------------
        // FitVids - make all videos full width ( http://fitvidsjs.com/ )

        //let $video = $('.video'); // TODO: .the-content --> .video
        let $video = $('.the-content');
        if (isThere($video))
            $video.fitVids();




        // =========================================================================================================
        // Functions
        // =========================================================================================================

        // -------------------------------------------------------------------------------------------------
        // Header - Sliding part (logo + menu)

        function headerSliding_init() {

            let $headerMain = $header.find('.main-part:first'),
                headerMainContents = $headerMain.html(),
                headerSlidingContents = headerMainContents.replaceAll(/menu\-main/g, 'menu-sliding'),
                $headerMainLogo = $headerMain.find('.brand:first img:first'),
                headerMainLogo_src = $headerMainLogo.data('logo1-src');

            $headerMain.parent().append($('<div class="sliding-part">' + headerSlidingContents + '</div><!-- /.sliding-part -->'));

            if (headerMainLogo_src && (headerMainLogo_src != $headerMainLogo.attr('src')))
                $headerMainLogo.attr('src', headerMainLogo_src);

            let $headerSliding = $header.find('.sliding-part:first'),
                $headerSlidingLogo = $headerSliding.find('.brand:first img:first'),
                headerSlidingLogo_src = $headerSlidingLogo.data('logo2-src');

            if (headerSlidingLogo_src && (headerSlidingLogo_src != $headerSlidingLogo.attr('src')))
                $headerSlidingLogo.attr('src', headerSlidingLogo_src);

            $headerSlidingLogo.attr('data-logo1-src', null).attr('data-logo2-src', null);


            // --------------------------------

            // var $headerSliding = $header.find('.sliding-part:first');

            if (isThere($headerSliding)) {

                let lastScrollTop = 0;

                $window.scroll(function (event) {
                    var st = $(this).scrollTop();
                    if (st > lastScrollTop) {
                        $headerSliding.removeClass('visible');
                    } else {
                        if ($(document).scrollTop() < 40)
                            $headerSliding.removeClass('visible');
                        else if (st < (lastScrollTop - 11))
                            $headerSliding.addClass('visible');
                    }
                    lastScrollTop = st;
                });
            }
        }


        // -------------------------------------------------------------------------------------------------
        // Header - Mobile part (logo + toggle button + menu + contact data)

        function headerMobile_init() {

            let $headerMain = $header.find('.main-part:first'),
                headerMainContents = $headerMain.html(),
                headerMobileContents = headerMainContents.replaceAll(/menu\-main/g, 'menu-mobile'),
                $headerMainLogo = $headerMain.find('.brand:first img:first'),
                headerMainLogo_src = $headerMainLogo.data('logo1-src');

            $headerMain.parent().append($('<div class="mobile-part">' + headerMobileContents + '</div><!-- /.mobile-part -->'));

            if (headerMainLogo_src && (headerMainLogo_src != $headerMainLogo.attr('src')))
                $headerMainLogo.attr('src', headerMainLogo_src);

            let $headerMobile = $header.find('.mobile-part:first'),
                $headerMobileLogo = $headerMobile.find('.brand:first img:first'),
                headerMobileLogo_src = $headerMobileLogo.data('logo2-src');

            if (headerMobileLogo_src && (headerMobileLogo_src != $headerMobileLogo.attr('src')))
                $headerMobileLogo.attr('src', headerMobileLogo_src);

            $headerMainLogo.add($headerMobileLogo).attr('data-logo1-src', null).attr('data-logo2-src', null);

            let $navMenuMobile = $headerMobile.children('#nav-menu-mobile:first');
            $navMenuMobile.before('<div id="mobile-menu-toggle" class="toggle"><span></span><span></span><span></span></div><!-- #mobile-menu-toggle -->');
            $navMenuMobile.wrap('<div id="navigation-mobile-container"></div><!-- /.navigation-mobile-container -->');

            // --------------

            let $footerWidgets = $('#footer .widgets');
            if (isThere($footerWidgets)) {

                let $navMobileContainer = $headerMobile.children('#navigation-mobile-container:first');

                let $widgetsContact = $footerWidgets.find('.widget-aboutus,.widget-contact');
                if (isThere($widgetsContact)) {

                    let contactData = [],
                        field = $widgetsContact.find('.name:first');
                    if (field)
                        contactData[0] = field.text();

                    field = $widgetsContact.find('.city:first');
                    if (field) {
                        contactData[2] = field.text();
                        field = field.prev(); // street
                        if (field)
                            contactData[1] = field.text();

                    } else {
                        field = $widgetsContact.find('.address:first');
                        if (field)
                            contactData[1] = field.text();
                    }

                    field = $widgetsContact.find('.phone:first');
                    if (field)
                        contactData[3] = field.text().trim();
                    field = $widgetsContact.find('.email:first');
                    if (field)
                        contactData[4] = field.text().trim();

                    if (debug) {
                        console.log('========================' + "\n");
                        console.log('Contact data:' + "\n");
                        for (let i = 0; i < contactData.length; i++)
                            console.log('[' + i + '] = ' + contactData[i] + "\n");
                        console.log('========================' + "\n");
                    }

                    if (contactData) {
                        let mobileContact = '<div class="contact">';
                        mobileContact += '<p>';
                        if (contactData[0])
                            mobileContact += '<strong>' + contactData[0] + '</strong>';
                        if (contactData[1] || contactData[2]) {
                            mobileContact += '<br>';
                            if (contactData[1])
                                mobileContact += contactData[1] + '<br>';
                            if (contactData[2])
                                mobileContact += contactData[2];
                        }
                        mobileContact += '</p><p>';
                        if (contactData[3])
                            mobileContact += '<a href="tel:' + contactData[3] + '">' + contactData[3] + '</a><br>';
                        if (contactData[4])
                            mobileContact += '<a href="mailto:' + contactData[4] + '">' + contactData[4] + '</a>';
                        mobileContact += '</p>';

                        $navMobileContainer.append($(mobileContact));
                    }
                }

                // --------------

                let $widgetSocial = $footerWidgets.find('.widget-social:first');
                if (isThere($widgetSocial))
                    $widgetSocial.clone().appendTo($navMobileContainer).removeClass('widget-social').addClass('social');

            }

            // --------------------------------

            // let $headerMobile = $header.find('.mobile-part:first');

            if (isThere($headerMobile)) {

                //let $userContent = $main.find('> #primary > #content > .post:first > .the-content'),
                let $userContent = $main.find('> #primary .the-content'),
                    $sliderTop = $('#slider') // either template's "top slider" (#slider),
                        .add($('#gallery-slider')) // offer's "gallery slider" (#gallery-slider)
                        // or "user slider" (.slider) inside the content:
                        .add($userContent.find('> .wp-block-group.slider')),
                    $nextSiblingShifted = $sliderTop.next('#primary').find('.the-content > .wp-block-group')
                        .add($sliderTop.next('.wp-block-group'))
                        .filter('[class*=\'shift-up-\']'),
                    initialPaddingTop;

                let sliderTopVis = false;

                if (isThere($sliderTop)) {

                    if (debug) {
                        console.log('===> Slider at the top position in the content found!' + "\n");
                        if ($sliderTop.css('display') != 'none')
                            sliderTopVis = true;
                        console.log('- slider is' + (sliderTopVis ? '' : ' NOT') + ' visible.' + "\n");
                    }
                }

                headerMobile_process(); // first init

                $window.scroll(() => headerMobile_process())
                    .resize(() => headerMobile_process());

                function headerMobile_process() {

                    if (isMobile() && isThere($sliderTop)) {

                        if (!initialPaddingTop)
                            initialPaddingTop = parseInt($main.css('padding-top'));

                        if (debug)
                            console.log('initialPaddingTop = ' + initialPaddingTop + ' px' + "\n");

                        sliderTopVis = ($sliderTop.css('display') != 'none');

                        if (sliderTopVis) {
                            if ($window.scrollTop() > 100)
                                $headerMobile.addClass('bg');
                            else
                                $headerMobile.removeClass('bg');

                            $main.attr('style', null);

                            //$nextSiblingShifted.attr('style', null);

                        } else {
                            if (debug)
                                console.log('$headerMobile height = ' + $headerMobile.outerHeight() + ' px' + "\n");
                            $headerMobile.addClass('bg');
                            $main.css('padding-top', initialPaddingTop + $headerMobile.outerHeight() + 'px');

                            $nextSiblingShifted.css('margin-top', 'unset');
                        }

                    } else {
                        $headerMobile.removeClass('bg');
                        $main.attr('style', null);

                        $nextSiblingShifted.attr('style', null);
                    }
                }
            }
        }


        // -------------------------------------------------------------------------------------------------
        // Navigation toggle (mobile)

        function navToggleInteraction($navToggle) {

            var $toggleLines = $navToggle.children('span'),
                $navContainer = $('#navigation-mobile-container'),
                menuClicked = 0;

            $navToggle.click(() => menuToggle_handler());

            function menuToggle_handler() {

                if (menuClicked == 0) {
                    $toggleLines.eq(0).css('transform', 'rotate(45deg) translate(2px, 10px)');
                    $toggleLines.eq(1).css('opacity', '0');
                    $toggleLines.eq(2).css('transform', 'rotate(-45deg) translate(1px, -10px)');
                    $body.css('overflow-y', 'hidden');
                    $navContainer.fadeIn();
                    menuClicked = 1;
                    $navToggle.addClass('open');
                    $document.on('keyup', menuToggleEsc_handler);
                } else {
                    $toggleLines.eq(0).css('transform', 'none');
                    $toggleLines.eq(1).css('opacity', '1');
                    $toggleLines.eq(2).css('transform', 'none');
                    $navContainer.fadeOut(() => {
                        $body.css('overflow-y', 'revert').trigger('resize');
                    });
                    menuClicked = 0;
                    $navToggle.removeClass('open');
                    $document.off('keyup', menuToggleEsc_handler);
                }
            }

            function menuToggleEsc_handler(evt) {

                if (evt.keyCode == 27)
                    menuToggle_handler();
            }
        }


        // -------------------------------------------------------------------------------------------------
        // Navigation Menu

        function navMenuInteraction($nav) {

            $nav.on('tap click', '.menu-item-has-children > a', function (e) {
                return _navMenuClick(e, $(this));
            });

            $body.not($nav.find('.menu-item-has-children > a')).on('tap click', function (e) {
                if (isDesktop())
                    _menuItemsClose();
            });

            // ===================
            // TODO: temp
            $('#mobile-menu-toggle').on('tap click', function (e) {
                if (isMobile())
                    _menuItemsClose();
            });

            function _menuItemsClose() {
                $nav.find('.menu-item-has-children.waiting').removeClass('waiting');
                $nav.find('.menu-item-has-children.open').removeClass('open');
            }
        }

        function _navMenuClick(e, $menuItemAnchor) {

            var $menuItem = $menuItemAnchor.parent();

            if (isMobile()) { // Mobile menu
                e.stopPropagation();
                e.preventDefault();

                _menuItemAction(e, $menuItem);

            } else { // Desktop menu

                if (debug)
                    console.log('Navigation event type: ' + e.type + "\n");

                if ((e.type == 'tap') || (e.type == 'click')) {

                    if ($menuItem.hasClass('menu-item-has-children')) {
                        e.stopPropagation();
                        if (e.type == 'tap')
                            e.preventDefault();
                        else
                            return true;

                        _menuItemAction(e, $menuItem);
                    }
                }
            }


            function _menuItemAction(e, $menuItem) {

                var $menuItemAncestors = $menuItem.parents('.menu-item-has-children'),
                    $menuAllItems = $menuItem.closest('.navigation').find('.menu-item');

                $menuAllItems.filter('.open').not($menuItem).not($menuItemAncestors).removeClass('open');
                $menuAllItems.filter('.waiting').not($menuItem).removeClass('waiting');

                var href = $menuItemAnchor.attr('href');
                if ((typeof href == 'undefined') || (href.charAt(href.length - 1) == '#'))
                    href = false;

                if ($menuItem.hasClass('menu-item-has-children')) {

                    if ($menuItem.hasClass('open')) {
                        if ($menuItem.hasClass('waiting'))
                            window.location.href = href;
                        else
                            $menuItem.removeClass('open');
                    } else {
                        $menuItem.addClass('open');
                        if (href) {
                            $menuItem.addClass('waiting');
                            window.setTimeout(function () {
                                $menuItem.removeClass('waiting');
                            }, 1400);
                        }
                    }

                } else if (href)
                    window.location.href = href;
            }
        }


        // -------------------------------------------------------------------------------------------------
        // Sliders (pre-)initialization

        function sliders_init($sliders) {

            $templateSlider = $('#slider');
            if (isThere($templateSlider)) {
                $moreButton = $templateSlider.children('.theres-more-button:first');
                if (isThere($moreButton))
                    moreButton_init();
            }

            // -------------------------------------------

            let $_sliders = $([]),
                tmp_sliderData;

            $sliders.each((i, v) => {

                let $slider = $(v), // initial element
                    $_slider = ($slider.hasClass('_slider') ? $slider : $slider.children(':first'));

                if ($_slider != $slider) {

                    $_slider.addClass('_slider');

                    if ($slider.attr('id') == 'slider')
                        $_slider.attr('data-type', 'template-slider');

                    else if ($slider.attr('id') == 'gallery-slider')
                        $_slider.attr('data-type', 'gallery-slider');

                    else if ($slider.hasClass('wp-block-group')) { // WP Block Editor
                        //if ($slider.hasClass('.slider')) {

                        $_slider.attr('data-type', 'user-slider');

                        if ($slider.hasClass('auto') || ($slider.hasClass('nocontrols') && $slider.hasClass('nomousedrag'))) {
                            if (debug && $slider.hasClass('auto'))
                                console.log('*** userSlider has class \'auto\' ***' + "\n");
                            $_slider.attr('data-auto', true);
                        }

                        if ($slider.hasClass('carousel')) {
                            if (debug)
                                console.log('*** userSlider has class \'carousel\' ***' + "\n");
                            $_slider.attr('data-mode', 1);
                        }

                        if ($slider.hasClass('noloop')) {
                            if (debug)
                                console.log('*** userSlider has class \'noloop\' ***' + "\n");
                            $_slider.attr('data-loop', false);
                        } else
                            $_slider.attr('data-loop', true);

                        if ($slider.hasClass('rewind')) {
                            if (debug)
                                console.log('*** userSlider has class \'rewind\' ***' + "\n");
                            $_slider.attr('data-rewind', true);
                        }

                        if ($slider.hasClass('nocontrols')) {
                            if (debug)
                                console.log('*** userSlider has class \'nocontrols\' ***' + "\n");
                            $_slider.attr('data-controls', false);
                        } else
                            $_slider.attr('data-controls', true);

                        if ($slider.hasClass('nomousedrag')) {
                            if (debug)
                                console.log('*** userSlider has class \'nomousedrag\' ***' + "\n");
                            $_slider.attr('data-mouse-drag', false);
                        } else
                            $_slider.attr('data-mouse-drag', true);

                    } else if ($slider.hasClass('offers'))
                        $_slider.attr('data-type', 'offers-slider');

                } else if ($_slider.hasClass('image') && $_slider.parent().hasClass('inner')) { // Offers List slider

                    if (typeof $_slider.data('type') != 'undefined')
                        tmp_sliderData = $_slider.data();
                    else
                        $.each(tmp_sliderData, function (v) {
                            $_slider.attr('data-' + v, tmp_sliderData[v]);
                        });
                }

                // ------------

                $_slider.addClass('owl-carousel');

                // ------------

                // Disabling slider initialization on single item (or empty set)

                if ($_slider.attr('data-type') != 'gallery-slider') {

                    let $items = $_slider.children();
                    if ($items.length < 2) {
                        $_slider.addClass('disabled');
                        return true;
                    }
                }

                $_sliders.push($_slider);
            });


            // -------------------------------------------

            if (isThere($_sliders))
                owlCarousels_start($_sliders);
        }

        // There's More Button

        function moreButton_init() {

            $document.ready(() => {
                moreButton_process();
            });

            $window.resize(() => {
                moreButton_process();
            });
        }

        function moreButton_process() {

            let $buttonContainer = $templateSlider;//$moreButton.closest('#slider');

            if (debug) {
                console.log("\n" + '=== moreButton_process() ===' + "\n");
                console.log('window height = ' + $window.height() + 'px' + "\n");
                console.log('button container height = ' + $buttonContainer.height() + 'px' + "\n");
            }

            if ($window.height() > ($buttonContainer.height() + buttonMore_activationMargin))
                $moreButton.removeClass('visible');
            else
                $moreButton.addClass('visible');
        }


        // Owl Carousel(s)

        function owlCarousels_start($_sliders) {

            if (debug)
                console.log('=> owlCarousels_start() called...' + "\n" + '- number of sliders passed in: ' + $_sliders.length + "\n");

            _owlCarousels_ctrlSwitch();
            $window.on('resize', () => _owlCarousels_ctrlSwitch());

            function _owlCarousels_ctrlSwitch() {

                if (debug)
                    console.log('----- $_sliders resized! -----' + "\n");

                $_sliders.each((i, v) => {
                    let $_slider = $(v);

                    if (Math.round($_slider.width()) < 640)
                        $_slider.addClass('_ctrl-h').removeClass('_ctrl-v');
                    else
                        $_slider.addClass('_ctrl-v').removeClass('_ctrl-h');
                });
            }


            // ---------------------------------------------------
            // Strona główna: slider pełnoekranowy

            let $tplSliders = $_sliders.filter(function () { return ($(this).data('type') == 'template-slider'); });

            if (isThere($tplSliders)) {

                let $tplSlider = $tplSliders[0];

                $tplSlider.owlCarousel({
                    rtl: false,
                    items: 1,
                    autoplay: !!$tplSlider.data('auto'), // true
                    autoplayTimeout: $tplSlider.data('auto-time') || 5000,
                    loop: !!$tplSlider.data('loop'), // true
                    rewind: !!$tplSlider.data('rewind'), // false
                    lazyLoad: true,
                    lazyLoadEager: 1,
                    center: false,
                    autoHeight: false,
                    autoWidth: false,
                    mouseDrag: !!$tplSlider.data('mouse-drag'), // false
                    //responsiveBaseElement: 'li:first > *',
                    animateIn: 'fadeIn',
                    animateOut: 'fadeOut',
                    nav: !!$tplSlider.data('controls'), // false
                    navText: ['', ''],
                    dots: !!$tplSlider.data('nav'), // false
                    checkVisible: false
                });
            }


            // ---------------------------------------------------
            // Lista Ofert / Widget "Oferty": mini-galeria - slider

            let $listSliders = $_sliders.filter(function () { return ($(this).data('type') == 'list-slider'); });

            if (isThere($listSliders)) {

                if (debug)
                    console.log('=== owlCarousels_start() ===' + "\n"
                        + '$listSliders.length = ' + $listSliders.length + "\n" +
                        + '$listSliders = ' + $listSliders + "\n");

                let $firstSlider;

                $listSliders.each((i, v) => {

                    let $listSlider = $(v);
                    if (!i)
                        $firstSlider = $listSlider;

                    $listSlider.owlCarousel({
                        items: 1,
                        autoplay: !!$firstSlider.data('auto'), // false
                        autoplayTimeout: $firstSlider.data('auto-time') || 5000,
                        loop: !!$firstSlider.data('loop'), // false
                        rewind: !!$firstSlider.data('rewind'), // true
                        lazyLoad: true,
                        lazyLoadEager: false,
                        center: false,
                        autoHeight: false,
                        autoWidth: false,
                        mouseDrag: !!$firstSlider.data('mouse-drag'), // true
                        touchDrag: true,
                        //responsiveBaseElement: 'img',
                        /*animateIn: 'fadeIn',
                        animateOut: 'fadeOut',*/
                        nav: !!$firstSlider.data('controls'), // true
                        navText: ['', ''],
                        dots: !!$firstSlider.data('nav'), // false
                        checkVisible: false
                    })
                        /*.css('cursor', 'pointer')
                        .on('click', (evt) => {
                            widgetOffers_imageClickHandler(evt);
                        })*/
                        .on('drag.owl.carousel', (evt) => {
                            if (debug)
                                console.log('Owl-Carousel content is dragged...' + "\n");
                        })
                    /*.on('changed.owl.carousel', (evt) => {
                        if (debug)
                            console.log('- event info: ' + evt.item.index + ' of ' + evt.item.count + ' items total.' + "\n");
                    });*/

                });

            }


            // ---------------------------------------------------
            // Szczegóły Oferty (lub Widget / Shortcode "Slider Offers"): galeria

            let $gallerySliders = $_sliders.filter(function () { return ($(this).data('type') == 'gallery-slider'); });

            if (isThere($gallerySliders)) {

                let $gallerySlider = $gallerySliders[0];

                $gallerySlider.owlCarousel({
                    items: 1,
                    smartSpeed: 300,
                    autoplay: !!$gallerySlider.data('auto'),
                    autoplayTimeout: $gallerySlider.data('auto-time') || 6000,
                    loop: !!$gallerySlider.data('loop'), // true
                    rewind: !!$gallerySlider.data('rewind'), // false,
                    lazyLoad: true,
                    lazyLoadEager: 1,
                    center: false,
                    autoHeight: false,
                    autoWidth: false,
                    mouseDrag: !!$gallerySlider.data('mouse-drag'), // true
                    touchDrag: true,
                    //responsiveBaseElement: 'li:first > *',
                    animateIn: 'fadeIn',
                    animateOut: 'fadeOut',
                    nav: !!$gallerySlider.data('controls'), // true
                    navText: ['', ''],
                    dots: !!$gallerySlider.data('nav'), // false
                    checkVisible: true,

                    callbacks: true,
                    onInitialized: _gallerySlider_loaded
                });


                // ---------------------

                function _gallerySlider_loaded() {

                    let $imgZoomed = $gallerySlider.find('li > a');

                    if (isThere($imgZoomed)) {

                        let $lg = $gallerySlider.find('.owl-stage:first');

                        $lg.attr('id', 'gallery-slider-oc-lg');

                        $imgZoomed.each(function () {

                            let imgZoomed_url = $(this).attr('href'),
                                $item = $(this).closest('.owl-item');

                            $item.attr('data-src', imgZoomed_url);
                        });

                        lightGallery_init($lg);
                    }
                }

            }


            // ---------------------------------------------------
            // Slider dowolny użytkownika (WP Block Editor -> .wp-block-group.slider) lub Slider Ofertowy (Widget)

            let $sliders = $_sliders.filter(function () { return (($(this).data('type') == 'user-slider') || ($(this).data('type') == 'offers-slider')); });

            /*if (debug)
                console.log('=== owlCarousels_start() ===' + "\n"
                + '$sliders.length = ' + $sliders.length + "\n" +
                + '$sliders = ' + $sliders + "\n");*/

            if (isThere($sliders))

                $sliders.each((i, v) => {
                    let $slider = $(v);

                    $slider.owlCarousel({
                        items: 1,
                        autoplay: (!!$slider.data('auto') && !$body.hasClass('debug')),
                        autoplayTimeout: $slider.data('auto-time') || 5000,
                        center: false,
                        autoHeight: false,
                        autoWidth: false,
                        mouseDrag: !!$slider.data('mouse-drag'), // true
                        touchDrag: true,
                        loop: !!$slider.data('loop'), // true
                        rewind: !!$slider.data('rewind'), // false
                        //responsiveBaseElement: 'figure img',
                        animateIn: 'fadeIn',
                        animateOut: 'fadeOut',
                        lazyLoad: true,
                        lazyLoadEager: 1,
                        nav: !!$slider.data('controls'), // true
                        navText: ['', ''],
                        dots: !!$slider.data('nav'), // false
                        checkVisible: false
                    });
                });

        }


        // -------------------------------------------------------------------------------------------------
        // lightGallery

        // - always visible:

        function lightGallery_init($lightGallery) {

            const gallery = window.lightGallery(document.getElementById($lightGallery.attr('id')), {
                plugins: [lgZoom, lgThumbnail],
                download: false,
                speed: 400,
                licenseKey: '2E49AE51-E3184BDD-B6195809-52CAD0F3'
            });

        }

        // - activated with custom button:

        function lightGalleryListener_init($buttons) {

            $buttons.each((i, v) => {

                const targetGalleryId = $(v).data('target'),
                    targetSrc = $('#' + targetGalleryId).children('div:first').data('src'),
                    gallery = window.lightGallery(document.getElementById(targetGalleryId), {
                        plugins: [lgZoom, lgThumbnail],
                        download: true,
                        //zoomFromOrigin: true,
                        //zoom: true,
                        //showZoomInOutIcons: true,
                        speed: 400,
                        licenseKey: '2E49AE51-E3184BDD-B6195809-52CAD0F3'
                    });

                if (debug) {
                    console.log('==============================' + "\n");
                    console.log('Target GALLERY = #' + targetGalleryId + "\n");
                    console.log('Target SRC = ' + targetSrc + "\n");
                    console.log('==============================' + "\n");
                }

                $(v).on('click', (evt) => {

                    evt.preventDefault();

                    if (debug)
                        console.log('BUTTON CLICKED...' + "\n");

                    gallery.openGallery();
                });

            });
        }


        // -------------------------------------------------------------------------------------------------
        // Offer image click handling (if not wrapped in anchor)

        /*function _offerImage_clickHandler(evt) {

            if (debug)
                console.log('Offer image has been clicked!' + "\n" + '- event target: ' + evt.target.nodeName + "\n");
            if (evt.target.nodeName == 'IMG') {
                let $inner = $(evt.target).closest('.inner'),
                    /!*$link = $inner.children('.link:first');
                if (!$link.length)*!/
                    $link = $inner.children('.info:first').find('a.link:first, .link:first > a:first');
                if ($link.length)
                    window.location.href = $link.prop('href');
            }
        }*/

        // -------------------------------------------------------------------------------------------------
        // Bookmark buttons handling

        function bookmarkButtons_init($buttons) {

            $buttons.each(function () {

                var $button = $(this);

                $button.on('click', (evt) => {
                    evt.preventDefault();

                    var $thisBtn = $(this),
                        oid = $thisBtn.attr('data-oid'),
                        added = ($thisBtn.attr('data-bookmark-state') == 1);

                    if (!added)
                        $thisBtn.addClass('adding');

                    $.getJSON('/?asariajax=bask_sw&oid=' + oid, {v: oid}, function (response) {

                        if (!!response) {

                            var hintAdd = (added ? $thisBtn.attr('data-bookmark-hint') : $thisBtn.attr('title')),
                                hintRemove = (added ? $thisBtn.attr('title') : $thisBtn.attr('data-bookmark-hint'));

                            if (response.inbasket == 1) {
                                $thisBtn.attr('data-bookmark-state', 1).addClass('added')
                                    .removeClass('far').addClass('fas')
                                    .attr('title', hintRemove).attr('data-bookmark-hint', hintAdd);//.removeClass('adding');

                                setTimeout(() => {
                                    $thisBtn.removeClass('adding');
                                }, 1500);
                            } else
                                $thisBtn.attr('data-bookmark-state', 0).removeClass('added')
                                    .removeClass('fas').addClass('far')
                                    .attr('title', hintAdd).attr('data-bookmark-hint', hintRemove);

                            $('.asariplug_widget_basket > a > span.asariplug_basket_num').text(response.basknum);
                        }
                    });
                });
            });

        }


        // -------------------------------------------------------------------------------------------------

        function selectpicker_init($elements) {

            $elements.selectpicker();

            /*var $btSelect = $('.bootstrap-select'),
                $ddMenu = $('.dropdown-menu');

            if (isThere($btSelect)) {
                $btSelect.on('shown.bs.dropdown', function () {
                    $ddMenu.removeClass('animation-fade-out').addClass('animation-fade-in');
                });

                $btSelect.on('hide.bs.dropdown', function () {
                    $ddMenu.removeClass('animation-fade-in').addClass('animation-fade-out');
                });

                $btSelect.on('hidden.bs.dropdown', function () {
                    var $this = $(this);
                    $this.addClass('open');
                    setTimeout(function () {
                        $this.removeClass('open');
                    }, 100);
                });

                $elements.change(function () {
                    if ($(this).val() != '')
                        $('.form-search .bootstrap-select.open').addClass('selected-option-check');
                    else
                        $('.form-search .bootstrap-select.open').removeClass('selected-option-check');
                });
            }*/
        }


        // -------------------------------------------------------------------------------------------------

        function linkSupport_categories($categories) {

            const $activeAreas = $categories.find('.wp-block-columns > .wp-block-column > .wp-block-cover');

            $activeAreas.each((i, v) => {
                const $activeArea = $(v),
                    $link = $activeArea.find('a:first');

                if (!isThere($link))
                    return true; // "continue"

                $activeArea
                    .on('click', function (evt) {
                        const href = $link.attr('href');
                        if (!href)
                            return true;
                        evt.preventDefault();
                        window.location.href = href;
                    })
                    .css('cursor', 'pointer');
            });

        }


    }); // (/document.ready)
    // ---------------------------------------------------------------------------------------------------------



    // =========================================================================================================
    // WINDOW-LOAD
    // =========================================================================================================

    /*$window.load(function () {


    });*/ // (/window.load)
    // ---------------------------------------------------------------------------------------------------------






    // =========================================================================================================
    // Tools

    function isThere(el) {

        return ((typeof el != 'undefined') && (el.length > 0));
    }

    // --------------------------------------------------------

    function isMobile() {

        return (Math.round($window.outerWidth()) < 768);
    }

    // --------------------------------------------------------

    function isDesktop() {

        return !isMobile();
    }

    // =================================================================================================

})(jQuery, google);

// ==================================================================================================================
// ==================================================================================================================
