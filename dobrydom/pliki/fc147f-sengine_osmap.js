//------------------------------------------------------------------------------
// sengine osm map js
//------------------------------------------------------------------------------
(function($) {

    let $body, debug;

    $.ajaxSetup({
        cache: true
    });

    $.fn.mapsearch = function(options) {

        let settings = $.extend({}, options);

        return $(this).each(function() {
            const centerCoords = {
                latitude: 52.229836,
                longitude: 21.011756
            }

            let zoom = 12;

            let self = $(this),
                investment_params = 1,
                currentMarker = null,
                areaSelect = null

            if (typeof self.data('center') != 'undefined') {
                const c = self.data('center').split(';');
                centerCoords.latitude = parseFloat(c[0]);
                centerCoords.longitude = parseFloat(c[1]);
            }

            if (typeof self.data('zoom') != 'undefined')
                zoom = parseInt(self.data('zoom'));

            const mapState= {
                center: centerCoords,
                zoom: zoom,
                mapa: null,
                isMapActive: false,
                isMapLoaded: false,
                isMapLoading: false,
                isBoundsScenario: false,
                currentBounds: null,
                currentMarker: null,
                markersLayer: null,
                areaSelect: null,
                isSelectAreaActive: false,
                isSetSelectAreaActive: false,
                isRemoveSelectAreaActive: false,
                isMapFilterActive: false,
                mapControls: {
                    localityTriggerBtn: $('.asariplug_sengine .f_location_locality_mapTrigger'),
                    setSelectArea:'',
                    removeSelectArea:'',
                },
                filterForm: {
                    el: $('.asariplug_sengine') ?? null,
                    controls: {
                        inputCX: $('.asariplug_sengine input[name="mapaCX"]:first'),
                        inputCY: $('.asariplug_sengine input[name="mapaCY"]:first'),
                        inputCZ: $('.asariplug_sengine input[name="mapaCZ"]:first'),
                        inputMapa: $('.asariplug_sengine input[name="mapa"]'),
                        inputMapaVis: $('.asariplug_sengine input[name="mapaVis"]'),
                    }
                }
            };

            const mapStateChangedEvent = new Event("mapStateChanged");

            const mapStateHandler = {
                get(target, key) {
                    if(typeof target[key] === "object" && target[key] !== null) {
                        return new Proxy(target[key], mapStateHandler)
                    }
                    return target[key]
                },
                set(target, prop, value) {
                    target[prop] = value;
                    document.dispatchEvent(mapStateChangedEvent)
                }
            }

            const proxyMapState = new Proxy(mapState, mapStateHandler)

            document.addEventListener('mapStateChanged', (e)=>{
                updateInterface()
            })

            function getFormData() {
                let {inputCX, inputCY, inputCZ, inputMapa, inputMapaVis} = mapState.filterForm.controls

                if (inputCX.length > 0 && parseFloat(inputCX.val()) > 0) {
                    proxyMapState.center.latitude = parseFloat(inputCX.val())
                }

                if (inputCY.length > 0 && parseFloat(inputCY.val()) > 0) {
                    proxyMapState.center.longitude = parseFloat(inputCY.val())
                }

                if (inputCZ.length > 0 && parseInt(inputCZ.val()) > 0) {
                    proxyMapState.zoom =  parseInt(inputCZ.val())
                }

                if (inputMapa.length > 0 && parseInt(inputMapa.val()) === 1) {
                    proxyMapState.isMapFilterActive = true
                } else {
                    proxyMapState.isMapFilterActive = false
                }

                if (inputMapaVis.length > 0 && parseInt(inputMapaVis.val()) === 1) {
                    proxyMapState.isMapActive = true
                }

                if ((typeof self.data('visible') != 'undefined') && self.data('visible')) {
                    proxyMapState.isMapActive = true
                }
            }

            function setFormData(input, value) {
                if (!mapState.filterForm.controls[input]) {
                    return false
                }
                mapState.filterForm.controls[input].val(value)
            }

            function initMap() {
                //initial data
                getFormData()
                updateInterface()

                const mapConfig = {
                    container: self.children('.asariplug_sengine_mapsearch_gmap').get(0),
                    mapType: osmMap.TYPE_OFFERS_SEARCH,
                    centerCoordinates: [mapState.center.latitude, mapState.center.longitude],
                    zoomLevel: mapState.zoom,
                }

                const mapa = new osmMap(mapConfig)
                mapa.create()
                proxyMapState.mapa = mapa

                if (mapState.isMapActive) {
                    loadNewMarkers().then(()=> {
                        if (mapState.isMapFilterActive && !mapState.isSetSelectAreaActive && !mapState.isSelectAreaActive) {
                            addSelectArea()
                        }
                    })
                }

                mapa.map.on('moveend', (e)=> {
                    setTimeout(()=>{
                        loadNewMarkers().then((res)=>{
                            mapStoreCenter()
                        })
                    }, 100)
                })

                return mapa
            }

            initMap()

            function updateInterface() {
                $cancelBtn = $('.asariplug_sengine_mapsearch_mapCancel')
                $addBtn = $('.asariplug_sengine_mapsearch_mapSelect')

                if (!mapState.isMapActive) {
                    self.css('display', 'none');
                } else {
                    self.css('display', 'block');
                }

                $('.f_location_locality_mapSelected').css('display', (mapState.isMapFilterActive ? 'block' : 'none'));

                if (mapState.isSelectAreaActive) {
                    $cancelBtn && $cancelBtn.show()
                    $addBtn && $addBtn.hide()
                } else {
                    $cancelBtn && $cancelBtn.hide()
                    $addBtn && $addBtn.show()
                }

                mapState.mapControls.localityTriggerBtn.css('display', 'block');
            }

            function deleteSelectArea() {
                const inputs = mapState.filterForm.controls
                setFormData('inputCX',0)
                setFormData('inputCY',0)
                setFormData('inputCZ',0)
                setFormData('inputMapa',0)
                //setFormData('inputMapaVis', 0)

                mapState.areaSelect.remove()
                proxyMapState.isSelectAreaActive = false
                proxyMapState.isMapFilterActive = false
            }

            function mapStoreCenter() {
                const map = mapState.mapa.map
                const {inputCX, inputCY, inputCZ} = mapState.filterForm.controls
                const {lat, lng} = map.getBounds().getCenter()

                setFormData('inputCX', lat.toString())
                setFormData('inputCY', lng.toString())
                setFormData('inputCZ', map.getZoom())

                mapState.currentBounds = map.getBounds()
            }

            //  load view --------------------------------------------------------------

            function loadNewMarkers() {

                let bounds = mapState.mapa.map.getBounds()
                if (mapState.isBoundsScenario && bounds != mapState.currentBounds && !mapState.isMapLoading) {
                    mapState.isMapLoaded = false
                }

                if (mapState.isMapLoaded || mapState.isMapLoading) {
                    return Promise.resolve(true);
                }

                const map = mapState.mapa

                if (debug)
                    console.log('[Plugin] loadNewMarkers() executed...' + "\n");

                if ((typeof map.map.getBounds() !== 'object')) {
                    newMarkers = [];
                }

                let q = '/?asariajax=maploc',
                    fget = jQuery('.asariplug_sengine form').serializeArray(),
                    requestType = 'get',
                    postData = {};

                const strUrlParams = decodeURI(location.search.substring(1)).replace(/"/g, '\\"').replace(/&/g, '","').replace(/=/g,'":"');

                if (strUrlParams) {
                    try {
                        postData = JSON.parse('{"' + strUrlParams + '"}');
                        const urlParams = Object.entries(postData).map(e => e.join('=')).join('&');

                        if (urlParams) {
                            q += '&' + urlParams
                        }
                    } catch (e) {
                        console.log(e)
                    }
                }

                if (typeof customerSpace !== 'undefined' && customerSpace.spaceListAjaxUrl
                    && customerSpace.spaceListAjaxAction) {
                    q = customerSpace.spaceListAjaxUrl;
                    requestType = 'post';
                    postData.action = customerSpace.spaceListAjaxAction;
                    postData.token = customerSpace.spaceListAjaxToken;
                }

                if (((typeof self.data('ignorebounds') != 'undefined') && !self.data('ignorebounds'))
                    || (typeof self.data('ignorebounds') == 'undefined')) {

                    //let bounds = map.map.getBounds().toBBoxString();
                    let bounds = map.map.getBounds();
                    proxyMapState.currentBounds = bounds
                    bounds = bounds._southWest.lat + ',' + bounds._southWest.lng + ',' + bounds._northEast.lat + ',' + bounds._northEast.lng;

                // exit if map bounds haven't changed
                    if ((typeof fget['bounds'] != 'undefined') && (fget['bounds'] == bounds))
                        return;

                    proxyMapState.isBoundsScenario = true;
                    q += '&bounds=' + bounds;
                }

                if ((typeof self.data('filter') != 'undefined') && (self.data('filter') != '')) {
                    //q += '&filter=' + self.data('filter');
                    const decoded = decodeURIComponent(decodeURIComponent(self.data('filter')));
                    const url = new URL(q,  window.location.origin);
                    const newParams = new URLSearchParams(decoded);

                    newParams.forEach((value, key) => {
                        url.searchParams.set(key, value);
                    });

                    q = url.toString();
                }

                if (typeof self.data('investment_params') != 'undefined')
                    investment_params = self.data('investment_params');

                mapState.isMapLoading = true

                const getData = () => {
                    if (requestType === 'get') {
                        return $.getJSON(q)
                    }
                    if (requestType === 'post') {
                        return new Promise((resolve, reject) => {
                            $.ajax({
                                type: "post",
                                url: q,
                                data: postData
                            }).done((res) => {
                                resolve(JSON.parse(res))
                            }).fail((err) => {
                                reject(err)
                            })
                        });
                    }
                }

                return getData(q, requestType).then(function(locations) {

                    if (mapState.isBoundsScenario) {
                        mapState.markersLayer && mapState.markersLayer.clearLayers();
                    }

                    let newMarkers = [];

                    let markers = L.markerClusterGroup({
                        showCoverageOnHover: false,
                    });

                    for (let i = 0; i < locations.length; i++) {
                        let marker = map.setMarker({
                            x:locations[i][4],
                            y:locations[i][3],
                            label:locations[i][0],
                            forCluster:true
                        })

                        let pictureLabel = document.createElement('img');
                        pictureLabel.src = locations[i][7];

                        marker.number = (locations[i][13] ? Number(locations[i][13]) : 1);

                        if (marker.number > 1) {
                            marker.labelContent = '<div style="position:absolute;top:0;left:0;width:28px;line-height:28px;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;font-style:normal;text-decoration:none;text-align:center;color:#581818;">';
                            marker.labelContent += locations[i][13];
                            marker.labelContent += '</div>';
                        } else {
                            marker.labelContent = pictureLabel;
                        }

                        let ihstr = '';

                        if (marker.number > 1)
                            ihstr += infobox_preparePager(marker.number);

                        ihstr += '<div class="infobox-inner" ' +
                            'data-geo="' + locations[i][3] + ';' + locations[i][4] + '" ' +
                            'data-id="' + locations[i][14] + '">';

                        ihstr += infobox_prepareInner(locations[i]);

                        ihstr += '</div><!-- /.infobox-inner -->';

                        let popupClassName = 'infobox-wrapper osm-popup'
                        if (marker.number > 1)
                            popupClassName += ' osm-popup_pager';

                        let popup = L.popup({
                            className: popupClassName
                        }).setContent(ihstr);

                        marker.bindPopup(popup).openPopup();
                        marker.on('click', (e) => {
                            const cnt = marker._popup.getContent();
                            const div = document.createElement('div');
                            div.innerHTML = cnt;
                            const firstImage = div.getElementsByTagName('img')[0]
                            let imgSrc = firstImage ? firstImage.src : ""

                            if (!imgSrc || imgSrc == window.location.href) {
                                let q = '/?asariajax=mapoffer&id_asari=' + locations[i][14];
                                $.getJSON(q, function(offerData) {
                                    firstImage.src = offerData[6];

                                    if (locations[i][6]) {
                                        firstImage.src = locations[i][6]
                                    }

                                    if (offerData[5]) {
                                        const links = div.getElementsByTagName("a");
                                        for (const link of links) {
                                            link.setAttribute("href", offerData[5]);
                                        }
                                    }

                                    marker._popup.setContent(div.innerHTML)
                                });
                            }

                            currentMarker = marker;

                            infobox_pagerInit(marker);
                        })

                        const markerWidth = 34;
                        const markerHeight = 42;
                        const markerHtml = [
                            '<div class="marker-style" data-width="' + markerWidth + '" data-height="' + markerHeight + '">',
                            '<img src="' + pictureLabel.src + '"/>',
                            '</div>',
                        ];
                        const osmIcon = L.divIcon({
                            html: markerHtml.join(''),
                            className: 'osm-div-icon',
                            iconSize: [markerWidth, markerHeight],
                            iconAnchor: [15, markerHeight]
                        });
                        marker.setIcon(osmIcon)
                        newMarkers.push(marker)
                        markers.addLayer(marker)
                    }

                    if (newMarkers.length > 0) {
                        map.map.addLayer(markers)
                        mapState.markersLayer = markers
                    }


                    if (newMarkers.length > 0 && !mapState.isMapFilterActive && !mapState.isBoundsScenario) {
                        map.zoomToMapObjects()
                    }

                    mapState.isMapLoading = false
                    mapState.isMapLoaded = true

                });
            }

            const toggleMap = () => {
                if (mapState.isMapActive == true) {
                    proxyMapState.isMapActive = 0
                    setFormData('inputMapaVis', 0)

                    self.slideUp(800)
                } else {
                    proxyMapState.isMapActive = 1
                    setFormData('inputMapaVis', 1)

                    self.slideDown(800, (e) => {
                        loadNewMarkers()
                    })
                }
            }

            const toggleMapSelect=()=>{
                if (!mapState.isMapActive) {
                    return false
                }

                if (!mapState.isSelectAreaActive) {
                    proxyMapState.isSetSelectAreaActive = true
                    proxyMapState.isRemoveSelectAreaActive = false
                } else {
                    proxyMapState.isSetSelectAreaActive = false
                    proxyMapState.isRemoveSelectAreaActive = true
                }
            }

            $(document).on('click','.asariplug_sengine_mapsearch_viewselect_toggle, .f_location_locality_mapTrigger', (e)=> {
                toggleMap()
                toggleMapSelect()
            })

            $(document).on('click', '.asariplug_sengine_mapsearch_viewoffers_toggle', (e) => {
                toggleMap()
                e.target.blur()
            })

            $(document).on('click', '.asariplug_sengine_mapsearch_mapCancel', (e) => {
                deleteSelectArea()
            })

            $(document).on('click', '.asariplug_sengine_mapsearch_mapSelect', (e) => {
                addSelectArea()
            })

            function addSelectArea() {
                let config = {
                    width:200, height:250
                }

                if (mapState.isMapFilterActive) {
                    config = getAreaSelectDimensions()
                }

                areaSelect = L.areaSelect(config);

                areaSelect.on("change", function() {
                    if (!mapState.isSelectAreaActive) {
                        return
                    }

                    let bounds = this.getBounds();
                    $('input[name="mapaY1"]').val(bounds.getSouthWest().lat);
                    $('input[name="mapaX1"]').val(bounds.getSouthWest().lng);
                    $('input[name="mapaY2"]').val(bounds.getNorthEast().lat);
                    $('input[name="mapaX2"]').val(bounds.getNorthEast().lng);

                    setFormData('inputMapa', 1)
                    setFormData('inputMapaVis', 1)

                    saveAreaSelectDimensions();
                });

                areaSelect.addTo(mapState.mapa.map)

                proxyMapState.areaSelect = areaSelect
                proxyMapState.isSelectAreaActive = true
                proxyMapState.isMapFilterActive = true
            }

            function getStorageKey() {
                const hashCode = (str)=> {
                    var hash = 0,
                        i, chr;
                    if (str.length === 0) return hash;
                    for (i = 0; i < str.length; i++) {
                        chr = str.charCodeAt(i);
                        hash = ((hash << 5) - hash) + chr;
                        hash |= 0; // Convert to 32bit integer
                    }
                    return hash;
                }
                return 'osm-areaSelect' + hashCode(location.host + location.pathname)
            }
            function saveAreaSelectDimensions() {
                localStorage[getStorageKey()] = JSON.stringify({width: areaSelect.getWidth(), height: areaSelect.getHeight()})
            }

            function getAreaSelectDimensions() {
                return JSON.parse(localStorage[getStorageKey()])
            }

            function infobox_preparePager(numOffers) {
                var s = '';

                s += '<div class="infobox-pager">';
                s += '<div class="button prev disabled"><span>&lt;</span>&nbsp;poprzednia</div>';
                s += '<div class="infobox-pager-info">';
                s += '<span>1</span>/<span>' + numOffers + '</span>';
                s += '</div>';
                s += '<div class="button next">następna&nbsp;<span>&gt;</span></div>';
                s += '</div>';

                return s;
            }

            // --------------------------------

            function infobox_prepareInner(data, loadImage) {

                let s = '',
                    type = [0, 0],
                    inv = false;

                s += '<a href="' + data[5] + '">';
                s += '<div class="infobox-image" style="position:relative;">';
                s += '<img src="';
                if (loadImage)
                    s += data[6];
                s += '" width="250" height="155">';
                s += '<div>';

                if (data[9] != null) {
                    type[0] = data[9];
                    s += '<span class="infobox-type">' + data[11];
                    if (data[10] != null) {
                        type[1] = data[10];
                        s += ' &middot; ' + data[12];
                    }
                    s += '</span>';

                    inv = (type[0] == 'Investment');
                }

                if (!inv || investment_params) {

                    if (data[2].charAt(0) != '0')
                        s += '<span class="infobox-price">' + data[2] + '</span>';

                    if (data[8] != null)
                        s += '<span class="infobox-area">' + data[8] + '<span> m<sup>2</sup></span></span>';

                }

                s += '</div><!-- /.infobox-image -->';
                s += '</div><!-- /[overlay] -->';
                s += '</a>';
                s += '<div class="infobox-description">' +
                    '<div class="infobox-title"><a href="' + data[5] + '">' + data[0] + '</a></div>' +
                    '<div class="infobox-location">' + data[1] + '</div>' +
                    '</div><!-- /.infobox-description -->';

                return s;
            }

            // ----------------------------------------------------------------

            function infobox_pagerInit(marker) {
                var $infobox = self.find('.osm-popup_pager.osm-popup:visible'),
                    $pager = $infobox.find('.infobox-pager:first'),
                    $content = $infobox.find('.infobox-inner:first');

                if ($pager.length > 0) {
                    if ($content.attr('data-subids')) {
                        var ids = $content.attr('data-subids').split(','),
                            numOffers = ids.length,
                            currentIndex = ids.indexOf($content.attr('data-id'));
                        infobox_updatePagerUI($pager, currentIndex, numOffers);
                    }

                    $(document).on('click', '.osm-popup:visible .infobox-pager:first .button', function (e) {
                        e.stopPropagation();
                        e.preventDefault();
                        infobox_changeOffer($content, ($(this).hasClass('prev') ? -1 : 1), $pager);
                    });
                }
            }

            // --------------------------------

            function infobox_updatePagerUI(pagerElement, currentIndex, numOffers) {
                var $pager = $(pagerElement),
                    $info = $pager.find('.infobox-pager-info'),
                    $infoNum = $info.children('span:first-of-type'),
                    $infoAll = $info.children('span:nth-of-type(2)'),
                    $buttonPrev = $pager.find('.button.prev'),
                    $buttonNext = $pager.find('.button.next');

                $infoNum.text(currentIndex + 1);
                $infoAll.text(numOffers);

                if (currentIndex == 0)
                    $buttonPrev.addClass('disabled');
                else if ($buttonPrev.hasClass('disabled'))
                    $buttonPrev.removeClass('disabled');

                if (currentIndex == (numOffers - 1))
                    $buttonNext.addClass('disabled');
                else if ($buttonNext.hasClass('disabled'))
                    $buttonNext.removeClass('disabled');

                return $pager;
            }

            // --------------------------------

            function infobox_changeOffer(dataElement, direction, pagerElement) {
                if (!dataElement)
                    return false;

                var params = [],
                    tmp = '';

                if ($(dataElement).attr('data-geo')) {
                    var geo = $(dataElement).attr('data-geo');
                    tmp = geo.split(';');
                    params.f_geoLat = tmp[0];
                    params.f_geoLng = tmp[1];
                }
                if ($(dataElement).attr('data-parentid'))
                    params.f_parentId = $(dataElement).attr('data-parentid');
                if (!params)
                    return false;

                infobox_changeOffer2(dataElement, params, direction, pagerElement);
            }

            // --------------------------------

            function infobox_changeOffer2(dataElement, params, direction, pagerElement) {
                if (!dataElement || !params)
                    return false;

                if (!$(dataElement).attr('data-subids')) { // AJAX-load lub 'data-subids' uzupełnione wcześniej

                    var q = '/?asariajax=mapsuboffers&';
                    if (typeof params == 'object')
                        q += map_serialize(params);
                    else
                        q += params;

                    $.get(q, function(offerIds) {

                        var ids = offerIds.split(',');

                        if (ids.indexOf($(dataElement).attr('data-id')) == -1) { // jeśli konieczne,
                            ids = ids.unshift($(dataElement).attr('data-id')); //  dołącz główną ofertę na początku listy
                            offerIds = ids.join(',');
                        }

                        $(dataElement).attr('data-subids', offerIds);

                        infobox_changeOffer3(dataElement, ids, direction, pagerElement);
                    }, 'text');

                } else {
                    var ids = $(dataElement).attr('data-subids').split(',');
                    infobox_changeOffer3(dataElement, ids, direction, pagerElement);
                }
            }

            // --------------------------------

            function infobox_changeOffer3(dataElement, ids, direction, pagerElement) {

                if (!ids || !direction)
                    return false;

                var currentIndex = ids.indexOf($(dataElement).attr('data-id'));

                switch (direction) {
                    case -1:
                        if (currentIndex > 0) {
                            currentIndex--;
                        }
                        break;
                    case 1:
                        if (currentIndex < (ids.length - 1)) {
                            currentIndex++;
                        }
                        break;
                }

                var $pager = infobox_updatePagerUI(pagerElement, currentIndex, ids.length);
                infobox_changeOffer4(ids[currentIndex], dataElement, dataElement, $pager);
            }

            // --------------------------------

            function infobox_changeOffer4(offerId, contentElement, dataElement, pager) {
                if (!dataElement)
                    dataElement = contentElement;

                var q = '/?asariajax=mapoffer&id_asari=' + offerId;

                $.getJSON(q, function(offerData) {
                    var contents = infobox_prepareInner(offerData, false);
                    $(contentElement).html(contents);
                    $(contentElement).find('img:first').attr('src', offerData[6]);
                    $(dataElement).attr('data-id', offerId);

                    currentMarker.getPopup().setContent(pager[0].outerHTML + dataElement[0].outerHTML)
                });
            }

            // ==============================================
            // "Find My Location" button

            function btn_geoLoc_init() {

                $btn_geoLoc = $('.geo-location');

                if ($btn_geoLoc.length == 0)
                    return null;

                if (geoLoc_possible()) {

                    $btn_geoLoc.on('click', function() {
                        btn_geoLoc_handler($btn_geoLoc);
                    });

                } else
                    btn_geoLoc_hide($btn_geoLoc);

            }

            // --------------------------------

            function btn_geoLoc_handler($btn) {

                navigator.geolocation.getCurrentPosition(function(position) {
                    var pos = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };

                    mapa.setCenter(pos);

                }, function() { // error
                    if (debug)
                        console.log("\n" + '[asariPlug] Usługa navigator.geolocation.getCurrentPosition() niedostępna w przeglądarce.' + "\n\n");
                    btn_geoLoc_hide($btn);
                });
            }

            // --------------------------------

            function btn_geoLoc_hide($btn) {
                $btn.css('display', 'none');
            }

            // --------------------------------

            function geoLoc_possible() {

                if (!(typeof (navigator.geolocation) == 'object') || !(typeof (navigator.geolocation.getCurrentPosition) == 'function'))
                    return false;

                var browserChrome = navigator.userAgent.match(/Chrom(?:e|ium)\/([0-9]+)\./);

                if (!browserChrome)
                    return true;

                var chromeVersion = parseInt(browserChrome[1], 10);

                if (chromeVersion < 50)
                    return true;
                else // Chrome >= 50
                    return (window.location.protocol == 'https:');
                // https://developers.google.com/web/updates/2016/04/geolocation-on-secure-contexts-only
            }

            // --------------------------------

        }); // each map
    }; // function mapsearch

    // =================================================

    var map_serialize = function(obj, prefix) {
        var str = [], p;
        for (p in obj) {
            if (obj.hasOwnProperty(p)) {
                var k = prefix ? prefix + '[' + p + ']' : p, v = obj[p];
                str.push((v !== null && typeof v === 'object') ?
                    map_serialize(v, k) :
                    encodeURIComponent(k) + '=' + encodeURIComponent(v));
            }
        }
        return str.join('&');
    };

    // -------------------------------------------------

    const isThere = (el) => {
        return ((typeof el != 'undefined') && (el.length > 0));
    }

    $(document).ready(function() {

        $body = $('body:first');
        debug = $body.hasClass('debug');

        let $sengine_mapsearch = $('.asariplug_sengine_mapsearch');

        if (isThere($sengine_mapsearch)) {
            $sengine_mapsearch.mapsearch({});
        }

    });

}(jQuery));


L.AreaSelect = L.Class.extend({
    includes: L.Evented.prototype,

    options: {
        width: 200,
        height: 300,
        minWidth: 30,
        minHeight: 30,
        minHorizontalSpacing: 30,
        minVerticalSpacing: 30,
        keepAspectRatio: false,
    },

    initialize: function(options) {
        L.Util.setOptions(this, options);

        this._width = this.options.width;
        this._height = this.options.height;
    },

    addTo: function(map) {
        this.map = map;
        this._createElements();
        this._render();
        return this;
    },

    getBounds: function() {
        var size = this.map.getSize();
        var topRight = new L.Point();
        var bottomLeft = new L.Point();

        bottomLeft.x = Math.round((size.x - this._width) / 2);
        topRight.y = Math.round((size.y - this._height) / 2);
        topRight.x = size.x - bottomLeft.x;
        bottomLeft.y = size.y - topRight.y;

        var sw = this.map.containerPointToLatLng(bottomLeft);
        var ne = this.map.containerPointToLatLng(topRight);

        return new L.LatLngBounds(sw, ne);
    },

    getBBoxCoordinates: function() {
        var size = this.map.getSize();

        var topRight = new L.Point();
        var bottomLeft = new L.Point();
        var topLeft = new L.Point();
        var bottomRight = new L.Point();

        bottomLeft.x = Math.round((size.x - this._width) / 2);
        topRight.y = Math.round((size.y - this._height) / 2);
        topRight.x = size.x - bottomLeft.x;
        bottomLeft.y = size.y - topRight.y;

        topLeft.x = bottomLeft.x;
        topLeft.y = topRight.y;
        bottomRight.x = topRight.x;
        bottomRight.y = bottomLeft.y;

        var coordinates =
            [
                {"sw": this.map.containerPointToLatLng(bottomLeft)},
                {"nw": this.map.containerPointToLatLng(topLeft)},
                {"ne": this.map.containerPointToLatLng(topRight)},
                {"se": this.map.containerPointToLatLng(bottomRight)}
            ]

        return coordinates
    },

    remove: function() {
        this.map.off("moveend", this._onMapChange);
        this.map.off("zoomend", this._onMapChange);
        this.map.off("resize", this._onMapResize);

        this._container.parentNode.removeChild(this._container);
    },


    setDimensions: function(dimensions) {
        if (!dimensions)
            return;

        this._height = parseInt(dimensions.height) || this._height;
        this._width = parseInt(dimensions.width) || this._width;
        this._render();
        this.fire("change");
    },

    getWidth: function () {
        return this._width;
    },

    getHeight: function () {
        return this._height;
    },

    _createElements: function() {
        if (!!this._container)
            return;

        this._container = L.DomUtil.create("div", "leaflet-areaselect-container", this.map._controlContainer)
        this._topShade = L.DomUtil.create("div", "leaflet-areaselect-shade leaflet-control", this._container);
        this._bottomShade = L.DomUtil.create("div", "leaflet-areaselect-shade leaflet-control", this._container);
        this._leftShade = L.DomUtil.create("div", "leaflet-areaselect-shade leaflet-control", this._container);
        this._rightShade = L.DomUtil.create("div", "leaflet-areaselect-shade leaflet-control", this._container);

        this._nwHandle = L.DomUtil.create("div", "leaflet-areaselect-handle leaflet-control", this._container);
        this._swHandle = L.DomUtil.create("div", "leaflet-areaselect-handle leaflet-control", this._container);
        this._neHandle = L.DomUtil.create("div", "leaflet-areaselect-handle leaflet-control", this._container);
        this._seHandle = L.DomUtil.create("div", "leaflet-areaselect-handle leaflet-control", this._container);

        this._setUpHandlerEvents(this._nwHandle);
        this._setUpHandlerEvents(this._neHandle, -1, 1);
        this._setUpHandlerEvents(this._swHandle, 1, -1);
        this._setUpHandlerEvents(this._seHandle, -1, -1);

        this.map.on("moveend", this._onMapChange, this);
        this.map.on("zoomend", this._onMapChange, this);
        this.map.on("resize", this._onMapResize, this);

        this.fire("change");
    },

    _setUpHandlerEvents: function(handle, xMod, yMod) {
        xMod = xMod || 1;
        yMod = yMod || 1;

        var self = this;
        function onMouseDown(event) {
            event.stopPropagation();
            self.map.dragging.disable();

            L.DomEvent.removeListener(this, "touchstart mousedown", onMouseDown);
            var curX = event.pageX;
            var curY = event.pageY;
            var ratio = self._width / self._height;
            var size = self.map.getSize();
            var mapContainer = self.map.getContainer();

            function onMouseMove(event) {
                if (self.options.keepAspectRatio) {
                    var maxHeight = (self._height >= self._width ? size.y : size.y * (1/ratio) ) - Math.max(self.options.minVerticalSpacing, self.options.minHorizontalSpacing);
                    self._height += (curY - event.pageY) * 2 * yMod;
                    self._height = Math.max(self.options.minHeight, self.options.minWidth, self._height);
                    self._height = Math.min(maxHeight, self._height);
                    self._width = self._height * ratio;
                } else {
                    self._width += (curX - event.pageX) * 2 * xMod;
                    self._height += (curY - event.pageY) * 2 * yMod;
                    self._width = Math.max(self.options.minWidth, self._width);
                    self._height = Math.max(self.options.minHeight, self._height);
                    self._width = Math.min(size.x-self.options.minHorizontalSpacing, self._width);
                    self._height = Math.min(size.y-self.options.minVerticalSpacing, self._height);
                }

                curX = event.pageX;
                curY = event.pageY;
                self._render();
            }
            function onMouseUp(event) {
                self.map.dragging.enable();
                L.DomEvent.removeListener(mapContainer, "touchend mouseup", onMouseUp);
                L.DomEvent.removeListener(mapContainer, "touchmove mousemove", onMouseMove);
                L.DomEvent.addListener(handle, "touchstart mousedown", onMouseDown);
                self.fire("change");
            }
            L.DomEvent.addListener(mapContainer, "touchmove mousemove", onMouseMove);
            L.DomEvent.addListener(mapContainer, "touchend mouseup", onMouseUp);
        }
        L.DomEvent.addListener(handle, "touchstart mousedown", onMouseDown);
    },

    _onMapResize: function() {
        this._render();
    },

    _onMapChange: function() {
        this.fire("change");
    },

    _render: function() {
        var size = this.map.getSize();
        var handleOffset = Math.round(this._nwHandle.offsetWidth/2);

        var topBottomHeight = Math.round((size.y-this._height)/2);
        var leftRightWidth = Math.round((size.x-this._width)/2);

        function setDimensions(element, dimension) {
            element.style.width = dimension.width + "px";
            element.style.height = dimension.height + "px";
            element.style.top = dimension.top + "px";
            element.style.left = dimension.left + "px";
            element.style.bottom = dimension.bottom + "px";
            element.style.right = dimension.right + "px";
        }

        setDimensions(this._topShade, {width:size.x, height:topBottomHeight, top:0, left:0});
        setDimensions(this._bottomShade, {width:size.x, height:topBottomHeight, bottom:0, left:0});
        setDimensions(this._leftShade, {
            width: leftRightWidth,
            height: size.y-(topBottomHeight*2),
            top: topBottomHeight,
            left: 0
        });
        setDimensions(this._rightShade, {
            width: leftRightWidth,
            height: size.y-(topBottomHeight*2),
            top: topBottomHeight,
            right: 0
        });

        setDimensions(this._nwHandle, {left:leftRightWidth-handleOffset, top:topBottomHeight-7});
        setDimensions(this._neHandle, {right:leftRightWidth-handleOffset, top:topBottomHeight-7});
        setDimensions(this._swHandle, {left:leftRightWidth-handleOffset, bottom:topBottomHeight-7});
        setDimensions(this._seHandle, {right:leftRightWidth-handleOffset, bottom:topBottomHeight-7});
    }
});

L.areaSelect = function(options) {
    return new L.AreaSelect(options);
}