const asariMaps = {
    maps: []
}

class osmMap {

    #address = null;
    #map = null;
    #zoomEnabled = false;
    #errors = [];

    static get TYPE_CONTACT() {
        return 'contact';
    }
    static get TYPE_OFFERS_SEARCH() {
        return 'offers-search';
    }

    static get TYPE_OFFER() {
        return 'offer';
    }

    static get OBJECT_TYPE_MARKER() {
        return 'marker';
    }

    static get ZOOM_DEFAULT() {
        return 14;
    }

    static get PROVIDER_LEAFLET() {
        return 'leaflet';
    }

    static get PROVIDER_MAPBOX() {
        return 'mapbox';
    }

    mapObjects = {
        markers: [],
        polygons: [],
    };

    constructor({
                    container,
                    mapType,
                    zoomLevel,
                    mapProvider,
                    centerCoordinates,
                    onLoadCallback,
                }) {
        this.container = container;
        this.mapType = mapType;
        this.zoomLevel = zoomLevel ?? osmMap.ZOOM_DEFAULT
        this.mapProvider = mapProvider ?? osmMap.PROVIDER_LEAFLET
        this.initialCenterCoordinates = centerCoordinates ?? []
        this.onLoadCallback = onLoadCallback ?? false
    }

    get map() {
        return this.#map;
    }

    get address() {
        return this.#address;
    }

    getCoordinatesByAddress(address) {
        address = address.replace(/ul\.?\s*/i, "");

        const provider = new GeoSearch.OpenStreetMapProvider({
            params: {
                addressdetails: 1, // include additional address detail parts
            },
        });
        this.#address = address
        return provider.search({
            query: this.#address
        });
    }

    setInitialCenterCoordinates(centerCoordinates) {
        this.initialCenterCoordinates = centerCoordinates
    }

    setMarker({x, y, label, forCluster}){

        const markerOptions = {};

        // kolor z konfiguracji (opcja asariwww_map_marker_color); bez niego zadziała
        // reguła CSS .custom-map-marker { color: var(--color-1) } z asariwww_late.css
        const markerColor = window.mapConfig?.markerColor;
        const markerColorStyle = markerColor ? ` style="color:${markerColor}"` : '';

        // SVG marker as inline HTML
        const svgIcon = L.divIcon({
            className: "custom-map-marker",
            html: `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="30" height="40"${markerColorStyle}>
          <path d="M12 0C5.4 0 0 5.4 0 12c0 8.6 12 24 12 24s12-15.4 12-24C24 5.4 18.6 0 12 0z"
                fill="currentColor" stroke="white" stroke-width="2"/>
          <circle cx="12" cy="12" r="5" fill="white"/>
        </svg>
      `,
            iconAnchor: [15, 40],
            popupAnchor: [0, -35]
        });

        if (window.mapConfig && window.mapConfig?.markerType === 'svg') {
            markerOptions.icon = svgIcon;
        }

        const marker = L.marker([y, x], markerOptions)

        if (!forCluster) {
            let res = marker.addTo(this.#map)
        }

        if (label) {
            marker.bindPopup(label);
        }

        this.mapObjects.markers.push(marker)
        return marker
    }

    create() {
        let map = false

        if (!this.initialCenterCoordinates) {
            this.#errors.push('no valid coordinates provided')
            return false;
        }

        map = this.#drawMap(this.initialCenterCoordinates[0], this.initialCenterCoordinates[1])
        asariMaps.maps.push(this)

        if (this.mapType === osmMap.TYPE_CONTACT || this.mapType === osmMap.TYPE_OFFER) {
            this.setMarker({
                x:this.initialCenterCoordinates[1],
                y:this.initialCenterCoordinates[0]
            })
        }

        const resizeObserver = new ResizeObserver(() => {
            map.invalidateSize();
        });

        resizeObserver.observe(this.container);

        return map;
    }

    #drawMap(centerLat, centerLong) {
        const mapCenter = [centerLat, centerLong];
        const mapboxToken = '';

        this.#map = L.map(this.container, {
            center: [centerLat, centerLong],
            zoom: this.zoomLevel,
            zoomControl: false,
            scrollWheelZoom: false
        });

        //redefine zoom position
        L.control.zoom({
            position: 'bottomright'
        }).addTo(this.#map);

        //Load event callback
        this.onLoadCallback && this.#map.on('load', this.onLoadCallback)

        if (this.mapProvider === osmMap.PROVIDER_MAPBOX) {
            L.tileLayer('https://api.mapbox.com/styles/v1/{id}/tiles/{z}/{x}/{y}?access_token='+mapboxToken, {
                maxZoom: 18,
                id: 'mapbox/streets-v11',
                tileSize: 512,
                zoomOffset: -1,
                accessToken: mapboxToken // not mandatory
            }).addTo(this.#map);
        } else {
            L.tileLayer('//{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                subdomains: ['a', 'b', 'c']
            }).addTo(this.#map);
        }

        //this.#initZoomHandler()

        return this.#map
    }

    #initZoomHandler() {
        this.#map.on('click', () => {
            if (!this.#zoomEnabled) {
                this.#map.scrollWheelZoom.enable()
                this.#zoomEnabled = true
            } else {
                this.#map.scrollWheelZoom.disable()
                this.#zoomEnabled = false
            }
        })
        this.#map.on('mouseout', () => {
            this.#map.scrollWheelZoom.disable()
        })
    }

    zoomToMapObjects() {
        const group = new L.featureGroup(this.mapObjects.markers);
        this.#map.fitBounds(group.getBounds());
    }
}

getBlocks = () => {
    let blocks = []
    //contact rows
    const contactBlocks = document.querySelectorAll('.contact_row_map, .theme_map_contact')

    for (let i = 0; i < contactBlocks.length; i++) {
        let container = contactBlocks[i];
        let address = container.dataset.officeAddress ?? false;
        let ids = container.dataset.officeIds ?? false;

        if (!address && !ids) {
            // for contact map - try to find address from page content
            if (container.hasAttribute('data-office-ids')) {
                const cityElement = document.querySelector('.widget-aboutus .city');
                const streetElement = document.querySelector('.widget-aboutus .street');

                // Extract postal code and city separately
                const regex = /\d{2}-\d{3}/gm;
                const city = cityElement?cityElement.textContent.replace(regex, '') : false;

                if (city && streetElement && streetElement.textContent) {
                    address = city + ' ' + streetElement.textContent;
                }
            }
        }

        if (address) {
            if (address.lastIndexOf("/") > 0) {
                address = address.substring(0,address.lastIndexOf("/")).trim()
            }

            const map = new osmMap({
                container: contactBlocks[i],
                mapType: osmMap.TYPE_CONTACT,
            })

            map.getCoordinatesByAddress(address).then(value => {
                if (!value[0]) {
                    return Promise.resolve(false);
                }
                map.setInitialCenterCoordinates([value[0].y, value[0].x])
                map.create()
            }, reason => {
                console.log('error', reason)
                return Promise.reject(reason)
            });
        } else if(!ids) {
            return Promise.resolve(false);
        }

        if (ids) {
            let q = '/?themeajax=offices';
            q += ('&ids=' + ids);

            jQuery.getJSON(q).then(locations => {
                if (locations.length <= 0) {
                    return Promise.resolve(false);
                } else {
                    return Promise.resolve(locations);
                }
            }).then(res => {
                if(!res && window.mapConfig) {
                    let conf = window.mapConfig;

                    let data = {
                        action: 'office_loc',
                        security: conf.nonce,
                        ids: ids
                    };
                    return jQuery.post(conf.ajax_url, data);
                } else {
                    return Promise.resolve(res);
                }
            }).then(locations => {
                if (!locations || locations.length <= 0) {
                    return Promise.resolve('OSM Error: no locations found');
                }

                if (typeof locations === 'string') {
                    locations = JSON.parse(locations);
                }

                const mapConfig = {
                    container: container,
                    // ToDo: change to osmMap.TYPE_CONTACT
                    mapType: osmMap.TYPE_OFFERS_SEARCH,
                    centerCoordinates: [19.1343786, 52.87],
                }

                let mapa = new osmMap(mapConfig)
                mapa.create();

                for (let i = 0; i < locations.length; i++) {
                    let marker = mapa.setMarker({
                        x: locations[i][2],
                        y: locations[i][1],
                        label: locations[i][4] || false
                    })
                }

                mapa.zoomToMapObjects()
            }).catch((error) => {
                console.error(error);
            });
        }
    }

    // Offers
    const offerBlocks = document.querySelectorAll('.property_map, .property-detail-map')

    for (let i = 0; i < offerBlocks.length; i++) {
        let currentBlock = offerBlocks[i]
        let mapContainer = currentBlock.closest('.property_map_container') || currentBlock.parentElement

        if (currentBlock.id === 'property_map') {
            mapContainer = currentBlock
        }

        let propertyPos = currentBlock.dataset.position,
            propertyLat = null,
            propertyLng = null

        if (!propertyPos) {
            propertyLat = currentBlock.dataset.positionLat;
            if (!propertyLat) {
                mapContainer.style.display = "none";
                return false;
            }
            propertyLng = currentBlock.dataset.positionLng;
        } else {
            var delim = '';
            if (propertyPos.indexOf(';') != -1)
                delim = ';';
            else if (propertyPos.indexOf(',') != -1)
                delim = ',';
            else {
                mapContainer.style.display = "none";
                return false;
            }

            let pos_tmp = propertyPos.split(delim);
            if (!pos_tmp[0] || !pos_tmp[1]) {
                mapContainer.style.display = "none";
                return false;
            }
            propertyLat = parseFloat(pos_tmp[0]);
            propertyLng = parseFloat(pos_tmp[1]);
        }

        if (!propertyLat || !propertyLng) {
            return;
        }

        const map = new osmMap({
            container: mapContainer,
            mapType: osmMap.TYPE_OFFER,
            centerCoordinates: [propertyLat, propertyLng],
            zoomLevel: 14,
        })
        map.create()
    }
}

// odroczenie do DOMContentLoaded: window.mapConfig (inline przy 'asariplug') musi już istnieć,
// inaczej setMarker() nie zastosuje markera SVG dla mapy oferty (marker stawiany synchronicznie)
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', getBlocks);
} else {
    getBlocks();
}