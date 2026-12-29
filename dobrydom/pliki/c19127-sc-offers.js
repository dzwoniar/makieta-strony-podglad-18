(function($) {

    const swipeTimeout = 800;

    let
        $body = $('body:first'),
        $widgetOffers = $('.widget-offers'),
        swipeTimer = 0,
        clickLocked = false,
        debug = $body.hasClass('debug');

    if ($widgetOffers.length) {

        let $imgOuter = $widgetOffers.find('> .holder > .property > .inner > .image');

        if ($imgOuter.length) {

            $imgOuter.css('cursor', 'pointer');

            let $img = $imgOuter.children('img'); // TODO: *** w razie problemów z inicjalizacją przy włączonych slajderach, zmienić na ".find(...)" ***

            $img.on('swipe click', (evt) => { /* TODO: *** w celu wyeliminowania zaliczania eventu "click" przy czasie "swipe" dłuższym, niż "swipeTimeout", przerobić na obsługę "mouse... / touch..." + "start / move /end" ***
             patrz: [projekt] \ Notatki tymczasowe \ Mouse Swipe + Click */

                if (evt.target.nodeName == 'IMG') {

                    if (debug)
                        console.log('Offer image has registered an event | target: ' + evt.target.nodeName + ' | type: ' + evt.type + "\n");

                    if (evt.type == 'swipe') {
                        clickLocked = true;
                        swipeTimer = setTimeout(() => {
                            clickLocked = false;
                        }, swipeTimeout);
                    }

                    if (!clickLocked)
                        widgetOffers_imageClickHandler(evt);
                }
            });

        }

        // ---------------------------

        function widgetOffers_imageClickHandler(evt) {

            // if (evt.target.nodeName == 'IMG') {
                let $inner = $(evt.target).closest('.inner'),
                    /*$link = $inner.children('.link:first');
                if (!$link.length)*/
                    $link = $inner.children('.info:first').find('a.link-offer:first, .links:first > a:first');
                if ($link.length)
                    window.location.href = $link.prop('href');
            // }
        }

    }

})(jQuery);