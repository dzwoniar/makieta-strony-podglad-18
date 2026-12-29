(function ($) {
    var $window = $(window), $body, mapEngine, debug;

    $(document).ready(function () {
// =====================================================================================================================

        $body = $('body:first');
        //mapEngine = 0 | $body.hasClass('map-openstreet');
        debug = $body.hasClass('debug');

        var gmaps_wait, gmaps_wait_count = 0;
        gmaps_check_init();



// ----------------------------------------------------------------------------------
// Mapy - sprawdzenie

function gmaps_check_init() {

    if (isGmapsLoaded()) {

        gmapsSubpages_init();
        gmaps_noFont();

    } else if (gmaps_wait_count < 10) { // failover retries
        gmaps_wait = setTimeout(function() { gmaps_check_init(); }, 250 + (gmaps_wait_count * 250));
        gmaps_wait_count++;

        if (debug)
            console.log('[Theme: Google Maps - Subpages/Addons] Google Maps API not loaded yet. Initialization retry #' + gmaps_wait_count + "\n");
    }
}

// -------------------------------------------
// Mapy - start

function gmapsSubpages_init() {



    // -------------------------------------------
    // Oferta

    if (debug)
        console.log('[Theme: Google Maps - Subpages] Started...' + "\n");

    // -------------------------------------------
    // Kontakt

    var $contactRowMap = $('.theme_map_contact');
    if (isThere($contactRowMap)) {

        $contactRowMap.each(function() {
            var $this = $(this),
                $mapContainer = $this.closest('.theme_map_contact_container'),
                officeId = $this.data('officeId'),
                officeIds = $this.data('officeIds'),
                officeAddress = $this.data('officeAddress'),
                dataZoom = $this.data('mapZoom'),
                dataSingleOffice = $this.data('mapSingleoffice');
            if (!isThere($mapContainer))
                $mapContainer = $this.parent();
            /*if (!officeAddress) {
                $mapContainer.css('display', 'none');
                return false;
            }*/

            var elementId = (officeId ? ('theme_map_contact_' + officeId) : $this.attr('id'));

            var objectData = (officeIds ? ('i' + officeIds) : ('a' + officeAddress));

            var zoom = dataZoom || null,
                singleOffice = dataSingleOffice || null;

            //markerIcon = '/wp-content/themes/asaritemplate6/assets/img/marker.png';
            google.maps.event.addDomListener(window, 'load', theme_map_contact(elementId, objectData, zoom, singleOffice));
        });

    }

//}

// ----------------------------------------------------------------------------------

function theme_map_contact(elid, data, zoom, singleOffice) {

    var mapElement = document.getElementById(elid),

        ids = ((data.charAt(0) == 'i') ? data.substr(1) : null),//.split(','),
        address = ((data.charAt(0) == 'a') ? data.substr(1) : null);

    // Warszawa 52.229836 21.011756
    // Północ-Centrum (Lipno k. Włocławka) 51.9189046 19.1343786
    /*var mapLatitude = 52.229836,
        mapLongitude = 21.011756,*/
    var mapLatitude = 52.87,
        mapLongitude = 19.1343786,
        mapZoom = zoom || 6, // 13
        mapSingleOffice = singleOffice || false;

    var mapCenter = new google.maps.LatLng(mapLatitude, mapLongitude);

    var mapOptions = {
        zoom: mapZoom,
        center: mapCenter,
        mapTypeId: google.maps.MapTypeId.ROADMAP
        /*disableDefaultUI: false,
        scrollwheel: false*/
    };

    /*if (debug) {
        console.log('typeof mapStyles = '+(typeof mapStyles)+"\n");
        console.log('typeof markerIcon = '+(typeof markerIcon)+"\n");
        console.log("\n");
    }*/

    if (typeof mapStyles != 'undefined')
        mapOptions.styles = mapStyles;

    var map = new google.maps.Map(mapElement, mapOptions);

    // ------------

    // interface state

    var inter_showOffers = true,
        inter_showSelect = false,

        maploaded = false,
        markersfitted = false;

    // ------------

    var newMarkers = [];

    // ------------

    if (debug)
        console.log("\n" + '================' + "\n" + 'theme_map_contact(id, str):' + "\n" + '--------' + "\n" + 'id = ' + elid + "\n" + 'str = ' + "\n" + '----------------' + "\n\n");

    if (address != '') {

        var geocoder = new google.maps.Geocoder();

        geocoder.geocode({'address': address}, function(results, status) {

            if (status == google.maps.GeocoderStatus.OK)
                map.setCenter(results[0].geometry.location);

            if (mapSingleOffice) {

                newMarkers[0] = new google.maps.Marker({
                    //return new MarkerWithLabel({
                    map: map,
                    //position: new google.maps.LatLng(results[0].geometry.location),
                    position: results[0].geometry.location,
                    //label: labels[i % labels.length],
                    title: 'Centrala',
                    icon: '/wp-content/themes/asaritemplate2023/assets/img/maps/marker-1c.png',
                    labelAnchor: new google.maps.Point(50, 0),
                    labelClass: 'marker-style'
                });

                /*google.maps.event.addListener(newMarker, 'click', () => {
                    window.location.href = location[3];
                });*/
            }

        });

    }

    if (mapSingleOffice)
        return;


            // -----------------------------------

            google.maps.event.addListener(map, 'dragend', function() {

                //if (self.data('ignorebounds') != '1')
                    loadnewmarkers(map, ids);

                //map_storeCenter();
            });

            google.maps.event.addListener(map, 'resize', function() {

                //if (self.data('ignorebounds') != '1')
                    loadnewmarkers(map, ids);

                //map_storeCenter();
            });

            google.maps.event.addListener(map, 'zoom_changed', function() {

                //if (self.data('ignorebounds') != '1')
                    loadnewmarkers(map, ids);

                //map_storeCenter();
            });


            google.maps.event.addListener(map, 'idle', function() {

                if (!maploaded) {
                    loadnewmarkers(map, ids);
                    maploaded = true;
                }
            });

            // =========================================================================================================

        /*} else
            //alert('Nie można pokazać wybranej lokalizacji na mapie.');
        if (debug)
            console.log('\'theme_map_contact()\' -> GeoCoder - błąd: ' + status);
    });*/

// =====================================================================================================================
    // Markers - functions

    function loadnewmarkers(map, ids) {

        if (debug)
            console.log('[Theme] loadnewmarkers() executed...' + "\n");

        //if (!isGmapsLoaded() || (typeof map.getBounds() !== 'object') || !inter_showOffers)
        if ((typeof map.getBounds() !== 'object') || !inter_showOffers) {
            newMarkers = [];
            //markerCluster.clearMarkers();
            return false;
        }

        if (maploaded)
            return true;

        var search = false;

        q = '/?themeajax=offices';
        if (ids != null)
            q += ('&ids=' + ids);

        jQuery.getJSON(q, function(locations) {

            search = (locations.length < 15);

            var bounds = new google.maps.LatLngBounds();

            newMarkers = locations.map((location, i) => {
                var newMarker = new google.maps.Marker({
                    map: map,
                    position: new google.maps.LatLng(location[1], location[2]),
                    //title: 'Biuro',
                    title: location[4],
                    icon: '/wp-content/themes/asaritemplate2023/assets/img/maps/marker-2c.png',
                    labelAnchor: new google.maps.Point(50, 0),
                    labelClass: 'marker-style'
                });

                /*if (!i) { // only for the first result

                    map.panTo(new google.maps.LatLng(location[1], location[2]));

                    if (debug)
                        console.log('map zoom = ' + map.zoom + "\n"
                            + 'map zoom * 1.8333 = ' + (map.zoom * 1.8333) + "\n"
                            + 'rounded map zoom * 1.8333 = ' + Math.round(map.zoom * 1.8333) + "\n");

                    //map.setZoom(11);
                    map.setZoom(Math.round(map.zoom * 1.8333));
                }*/

                google.maps.event.addListener(newMarker, 'click', () => {
                    window.location.href = location[3];
                });

                //bounds.extend(newMarker.getPosition());
                bounds.extend(newMarker.position);

                return newMarker;
            });

            map.fitBounds(bounds, (search ? 0 : -48));
            if (map.getZoom() > 13)
                map.setZoom(13);
            map.panBy(0, (search ? -25 : -55));

            //map_fitmarkers();
        });

    }

    // -----------------------------------

    function markers_fix() {

        map.setZoom(mapZoom);
    }

    // -----------------------------------

    function map_fitmarkers() {

        if (inter_showOffers) {
            if ((newMarkers.length > 0) && self.data('markerfit')) {
                var bounds = new google.maps.LatLngBounds();
                for (var i = 0; i < newMarkers.length; i++)
                    bounds.extend(newMarkers[i].getPosition());

                map.fitBounds(bounds);
            }
            markersfitted = true;
        }
    }

    // -----------------------------------

    function map_storeCenter() {

        var tlat = map.getCenter().lat(),
            slat = tlat.toString(),

            tlng = map.getCenter().lng(),
            slng = tlng.toString();

        jQuery('input[name="mapaCX"]').val(slat.substr(0, 8));
        jQuery('input[name="mapaCY"]').val(slng.substr(0, 8));
        jQuery('input[name="mapaCZ"]').val(map.getZoom());
    }

    function map_restoreCenter() {

        if (self.data('markerfit') != '1') {

            if (jQuery('input[name="mapaCX"]').val() != '') {
                latitude = jQuery('input[name="mapaCX"]').val();
                longitude = jQuery('input[name="mapaCY"]').val();
                zoom = parseInt(jQuery('input[name="mapaCZ"]').val());

                map.panTo(new google.maps.LatLng(latitude, longitude));

                /*if (zoom <= 0)
                    zoom = 12;*/
                map.setZoom(zoom);
            }
        }
    }



// =====================================================================================================================
}

}

// ----------------------------------------------------------------------------------
// Zopobiegamy dołączaniu czcionki Roboto przez GMaps do nagłówka strony

        function gmaps_noFont() {

            var head = jQuery('head')[0],
                insertBefore = head.insertBefore;
            head.insertBefore = function(newElement, referenceElement) {
                if (newElement.href && newElement.href.indexOf('https://fonts.googleapis.com/css?family=Roboto') === 0)
                    return;
                insertBefore.call(head, newElement, referenceElement);
            };

        }

// ----------------------------------------------------------------------------------

        function isGmapsLoaded() {
            /*if (debug) {
                console.log('typeof window.MarkerClusterer = ' + typeof window.MarkerClusterer + "\n");
                console.log('typeof window.MarkerWithLabel = ' + typeof window.MarkerWithLabel + "\n");
                console.log('typeof window.InfoBox = ' + typeof window.InfoBox + "\n");
            }*/

            return (
                (typeof window.google == 'object')
                && (typeof window.google.maps == 'object')
                && (typeof window.google.maps.LatLng == 'function')

                /*&& (typeof window.MarkerClusterer == 'function')
                && (typeof window.MarkerWithLabel == 'function')
                && (typeof window.InfoBox == 'function')*/
            )
        }



// =====================================================================================================================
    });


// =================================================================================================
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

})(jQuery);